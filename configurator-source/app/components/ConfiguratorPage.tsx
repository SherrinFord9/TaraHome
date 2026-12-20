import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type RefObject,
  type ReactNode,
  type ComponentType,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  DoorOpen,
  Download,
  House,
  LampDesk,
  Map,
  Mail,
  Lightbulb,
  Minus,
  LockKeyhole,
  X,
  PanelsTopLeft,
  Plus,
  Radar,
  RotateCcw,
  Send,
  Shapes,
  Smartphone,
  Thermometer,
  WandSparkles,
  Waves,
  type LucideIcon,
} from 'lucide-react';
import {trackEvent} from './analytics';
import {applyMapCounts, clamp, coreGoals, editCount, inferEdits, kitFromQuery, kits, readPlanLink, selectKit,
  summarize, withRecommendation, resetCounts, defaultDoorSensors, defaultCameraZones,
  type CameraCoverage, type GoalId, type HomeType, type Kit, type ScopeDraft, type ScopeKey} from './home-plan';
import {isProduction, deliverPlan, emailDraft, preparePlanRequest, planRequestCopy, PlanDeliveryError, type PlanRequest, type DeliveryFailure} from './plan-delivery';
import {emptyPlacement, readPlacement, placementCounts, placementSubmission, type PlacementPlan} from './placement-plan';
import type PlacementPlanner from './PlacementPlanner';
import '../../styles/configurator.css';

type StepId = 'home' | 'goals' | 'scope' | 'review' | 'contact';
type DraftInput = ScopeDraft & {
  shared?: boolean;
  notes: string;
  placement: PlacementPlan;
};

type ContactInput = {
  name: string;
  email: string;
  phone: string;
  zipCode: string;
  message: string;
};

type StoredPlan = {
  version: 2;
  draft: DraftInput;
  step: StepId;
  furthestStep: number;
};

const PLAN_STORAGE_KEY = 'tara-configurator-plan-v2';

function trackDelivery(event: string, props: Record<string, string | number>) {
  try {trackEvent(event, props);} catch { /* Measurement must never block or reverse form delivery. */ }
}
const steps: Array<{id: StepId; shortLabel: string; label: string}> = [
  {id: 'home', shortLabel: 'Home', label: 'Your home'},
  {id: 'goals', shortLabel: 'Goals', label: 'What matters'},
  {id: 'scope', shortLabel: 'Scope', label: 'Recommended scope'},
  {id: 'review', shortLabel: 'Review', label: 'Review plan'},
  {id: 'contact', shortLabel: 'Send', label: 'Send plan'},
];

const initialDraft: DraftInput = {
  homeType: '',
  bedrooms: 3,
  levels: 1,
  planMode: 'undecided',
  goals: [],
  edits: {},
  rooms: 8,
  exteriorDoors: defaultDoorSensors,
  windows: 17,
  smartLights: 16,
  thermostats: 1,
  doorbells: 1,
  presenceZones: 7,
  cameraCoverage: 'none',
  cameraZones: 0,
  notes: '',
  placement: emptyPlacement(),
};

const initialContact: ContactInput = {
  name: '',
  email: '',
  phone: '',
  zipCode: '',
  message: '',
};

const homeOptions: Array<{
  id: Exclude<HomeType, ''>;
  title: string;
  body: string;
  Icon: LucideIcon;
}> = [
  {id: 'apartment', title: 'Apartment or condo', body: 'One unit in a shared building.', Icon: Building2},
  {id: 'townhouse', title: 'Townhouse', body: 'Attached home with its own entries.', Icon: PanelsTopLeft},
  {id: 'single-family', title: 'Single-family home', body: 'Detached home with private exterior.', Icon: House},
  {id: 'other', title: 'Something else', body: 'Cabin, ADU, duplex, or another layout.', Icon: Shapes},
];

const goalOptions: Array<{
  id: GoalId;
  title: string;
  body: string;
  Icon: LucideIcon;
}> = [
  {id: 'lighting', title: 'Lighting that follows the room', body: 'Scenes, switches, and lights that respond to presence.', Icon: Lightbulb},
  {id: 'comfort', title: 'More consistent comfort', body: 'Thermostat routines based on time, presence, and away mode.', Icon: Thermometer},
  {id: 'entry', title: 'Doors and packages', body: 'Door state, a smart doorbell, and useful arrival routines.', Icon: DoorOpen},
  {id: 'presence', title: 'Better presence detection', body: 'Know when a room is occupied without relying on a short timer.', Icon: Radar},
  {id: 'voice', title: 'Voice and local AI', body: 'One assistant for routines, suggestions, and system health.', Icon: Waves},
  {id: 'existing', title: 'Connect devices I own', body: 'Bring compatible lights, plugs, speakers, TVs, or vacuums together.', Icon: Smartphone},
];

const cameraOptions: Array<{
  id: Exclude<CameraCoverage, 'none'>;
  title: string;
  body: string;
  zones: number;
}> = [
  {id: 'entry', title: 'Entries', body: 'Front walk, packages, and a primary approach.', zones: defaultCameraZones},
  {id: 'perimeter', title: 'Exterior perimeter', body: 'Entries plus driveway, side gate, and yard.', zones: 5},
  {id: 'custom', title: 'Custom', body: 'Set the number of named areas yourself.', zones: 3},
];

const scopeItems: Array<{
  key: ScopeKey;
  label: string;
  helper: string;
  min: number;
  max: number;
}> = [
  {key: 'rooms', label: 'Rooms and key spaces', helper: 'Living spaces, bedrooms, offices, halls, and utility areas.', min: 1, max: 80},
  {key: 'exteriorDoors', label: 'Door sensors', helper: 'Count each exterior door you want to monitor.', min: 1, max: 40},
  {key: 'windows', label: 'Windows', helper: 'Openings that may need a labeled contact sensor.', min: 0, max: 180},
  {key: 'smartLights', label: 'Smart lights or zones', helper: 'Bulbs, switches, dimmers, or grouped lighting zones.', min: 0, max: 240},
  {key: 'thermostats', label: 'Thermostats', helper: 'Independent comfort zones or thermostat locations.', min: 0, max: 12},
  {key: 'doorbells', label: 'Doorbells', helper: 'Primary and secondary visitor entries.', min: 0, max: 8},
  {key: 'presenceZones', label: 'Presence zones', helper: 'Rooms that should know someone is still there.', min: 0, max: 80},
];

const homeTypeLabels: Record<Exclude<HomeType, ''>, string> = {
  apartment: 'Apartment or condo',
  townhouse: 'Townhouse',
  'single-family': 'Single-family home',
  other: 'Other home type',
};

const goalLabels = Object.fromEntries(goalOptions.map((goal) => [goal.id, goal.title])) as Record<GoalId, string>;

const usdFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

const preview = !isProduction();
const priceNotice = '* Device counts changed. We’ll confirm pricing before you order.';

function readStoredPlan(): StoredPlan | null {
  if (typeof window === 'undefined') return null;

  try {
    const parsed = JSON.parse(window.localStorage.getItem(PLAN_STORAGE_KEY) || 'null') as Partial<StoredPlan> | null;
    if (!parsed || parsed.version !== 2 || !parsed.draft || !steps.some((step) => step.id === parsed.step)) return null;

    const draft = parsed.draft as Partial<DraftInput>;
    const homeType = homeOptions.some((option) => option.id === draft.homeType) ? draft.homeType as HomeType : '';
    if (!homeType) return null;

    const goals = Array.isArray(draft.goals)
      ? draft.goals.filter((goal): goal is GoalId => goalOptions.some((option) => option.id === goal))
      : [];
    const restored = {...initialDraft, ...draft, homeType, goals, placement: readPlacement(draft.placement)};
    if (restored.planMode === 'selected' && !goals.length) restored.planMode = 'guided';
    restored.edits = draft.edits ?? inferEdits(restored);
    restored.exteriorDoors = restored.edits.exteriorDoors ?? defaultDoorSensors;
    return {
      version: 2,
      draft: restored,
      step: parsed.step as StepId,
      furthestStep: clamp(Number(parsed.furthestStep || 0), 0, steps.length - 1),
    };
  } catch {
    return null;
  }
}

function Counter({
  id,
  label,
  helper,
  value,
  min,
  max,
  onChange,
}: {
  id: string;
  label: string;
  helper?: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [empty, setEmpty] = useState(false);
  return (
    <div className="tara-cfg-counter">
      <div className="tara-cfg-counter-copy">
        <label htmlFor={id}>{label}</label>
        {helper && <span id={id + '-hint'}>{helper}</span>}
      </div>
      <div className="tara-cfg-counter-control">
        <button type="button" onClick={() => onChange(clamp(value - 1, min, max))} disabled={value <= min} aria-label={`Decrease ${label}`} title={`Decrease ${label}`}>
          <Minus aria-hidden="true" />
        </button>
        <input id={id} type="number" aria-describedby={helper ? id + '-hint' : undefined} inputMode="numeric" min={min} max={max} value={empty ? '' : value}
          onBlur={() => setEmpty(false)}
          onChange={event => {
            setEmpty(!event.target.value);
            if (event.target.value) onChange(clamp(Math.trunc(event.target.valueAsNumber), min, max));
          }} />
        <button type="button" onClick={() => onChange(clamp(value + 1, min, max))} disabled={value >= max} aria-label={`Increase ${label}`} title={`Increase ${label}`}>
          <Plus aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function ChoiceButton({
  selected,
  onClick,
  Icon,
  title,
  body,
  multiple = false,
}: {
  selected: boolean;
  onClick: () => void;
  Icon: LucideIcon;
  title: string;
  body: string;
  multiple?: boolean;
}) {
  return (
    <button type="button" className={`tara-cfg-choice ${selected ? 'is-selected' : ''}`} onClick={onClick} aria-pressed={selected}>
      <span className="tara-cfg-choice-icon" aria-hidden="true"><Icon /></span>
      <span className="tara-cfg-choice-copy">
        <strong>{title}</strong>
        <small>{body}</small>
      </span>
      <span className={`tara-cfg-choice-state ${multiple ? 'is-square' : ''}`} aria-hidden="true">
        {selected && <Check />}
      </span>
    </button>
  );
}

function StageHeader({eyebrow, title, body, headingRef}: {eyebrow: string; title: string; body: string; headingRef: RefObject<HTMLHeadingElement | null>}) {
  return (
    <header className="tara-cfg-stage-head">
      <p>{eyebrow}</p>
      <h1 id="tara-configurator-heading" ref={headingRef} tabIndex={-1}>{title}</h1>
      <div>{body}</div>
    </header>
  );
}

function StageActions({
  showBack,
  onBack,
  onContinue,
  continueLabel = 'Continue',
  disabled = false,
  icon,
}: {
  showBack: boolean;
  onBack: () => void;
  onContinue: () => void;
  continueLabel?: string;
  disabled?: boolean;
  icon?: ReactNode;
}) {
  return (
    <div className="tara-cfg-stage-actions">
      {showBack ? (
        <button type="button" className="tara-cfg-button tara-cfg-button--quiet" onClick={onBack}>
          <ArrowLeft aria-hidden="true" /> Back
        </button>
      ) : <span />}
      <button type="button" className="tara-cfg-button tara-cfg-button--primary" onClick={onContinue} disabled={disabled}>
        {continueLabel} {icon || <ArrowRight aria-hidden="true" />}
      </button>
    </div>
  );
}

export function ConfiguratorPage({planHash = ''}: {planHash?: string}) {
  const [pendingHash, setPendingHash] = useState(planHash);
  const incoming = useMemo(() => readPlanLink(pendingHash, initialDraft), [pendingHash]);
  const sharedPlan = incoming && summarize(incoming);
  const planDialog = useRef<HTMLDialogElement>(null);
  const dismissPlan = () => {
    planDialog.current?.close();
    setPendingHash('');
  };
  const [storedPlan] = useState(readStoredPlan);
  const [draft, setDraft] = useState<DraftInput>(() => {
    const current = storedPlan?.draft ?? initialDraft;
    const linkedKit = planHash ? null : kitFromQuery(location.search);
    return linkedKit ? selectKit(current, linkedKit) : current;
  });
  const [step, setStep] = useState<StepId>(storedPlan?.step || 'home');
  const [furthestStep, setFurthestStep] = useState(storedPlan?.furthestStep || 0);
  const [contact, setContact] = useState<ContactInput>(initialContact);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success' | 'preview' | 'email' | 'error'>('idle');
  const [deliveryFailure, setDeliveryFailure] = useState<DeliveryFailure>('network');
  const [requestRecord, setRequestRecord] = useState<PlanRequest>();
  const [providerSubmissionId, setProviderSubmissionId] = useState<string>();
  const requestRef = useRef<PlanRequest | undefined>(undefined);
  const submittingRef = useRef(false);
  const [showRestored, setShowRestored] = useState(Boolean(storedPlan));
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>(storedPlan ? 'saved' : 'idle');
  const [resetArmed, setResetArmed] = useState(false);
  const [plannerOpen, setPlannerOpen] = useState(false);
  const [Planner, setPlanner] = useState<ComponentType<Parameters<typeof PlacementPlanner>[0]> | null>(null);
  const [plannerLoading, setPlannerLoading] = useState(false);
  const [plannerError, setPlannerError] = useState('');
  const mapped = placementCounts(draft.placement);
  const openPlanner = async () => {
    setPlannerError('');
    if (Planner) {setPlannerOpen(true); return;}
    setPlannerLoading(true);
    try {
      const module = await import('./PlacementPlanner');
      setPlanner(() => module.default); setPlannerOpen(true);
    } catch {setPlannerError('The placement planner could not load. Check your connection and try again.');}
    finally {setPlannerLoading(false);}
  };
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(step);
  const kitDialog = useRef<HTMLDialogElement>(null);
  const finished = submitStatus === 'success' || submitStatus === 'preview';
  const locked = submitStatus === 'submitting' || submitStatus === 'success';
  const didTrackView = useRef(false);
  const stepIndex = steps.findIndex((item) => item.id === step);

  useEffect(() => {
    // A second link in the same tab changes only the fragment, without remounting React.
    const onHash = () => {
      const hash = location.hash;
      if (!hash.startsWith('#plan=')) return;
      history.replaceState(history.state, '', location.pathname + location.search);
      setPendingHash(hash);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    if (pendingHash && submitStatus !== 'submitting') planDialog.current?.showModal();
  }, [pendingHash, submitStatus]);

  const plan = useMemo(() => {
    const summary = summarize(draft);
    return {...summary, price: usdFormatter.format(summary.estimatedPrice)};
  }, [draft]);

  useEffect(() => {
    const url = new URL(location.href);
    if (url.searchParams.has('kit') || plan.kit === 'camera') url.searchParams.set('kit', plan.kit);
    history.replaceState({...history.state, plannerStep: step}, '', url);
  }, [plan.kit, step]);

  useEffect(() => {
    const onPop = (event: PopStateEvent) => {
      const target = event.state?.plannerStep;
      if (locked || !steps.some(item => item.id === target)) return;
      kitDialog.current?.close();
      setPlannerOpen(false);
      setSubmitStatus('idle');
      const index = steps.findIndex(item => item.id === target);
      setStep(!draft.homeType ? 'home' : index > 1 && !plan.effectiveGoals.length ? 'goals' : target);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [draft.homeType, locked, plan.effectiveGoals.length]);

  useEffect(() => {
    if (didTrackView.current) return;
    didTrackView.current = true;
    trackEvent('configurator_view', {category: 'configurator', restoredPlan: Boolean(storedPlan)});
  }, [storedPlan]);

  useEffect(() => {
    if (!draft.homeType || submitStatus === 'success') return;
    setSaveState('saving');
    const timeout = window.setTimeout(() => {
      const value: StoredPlan = {version: 2, draft, step, furthestStep};
      try {
        window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify(value));
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }, 220);
    return () => window.clearTimeout(timeout);
  }, [draft, step, furthestStep, submitStatus]);

  useEffect(() => {
    if (!draft.homeType || submitStatus === 'success') return;
    const flush = () => {
      try {window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({version: 2, draft, step, furthestStep} satisfies StoredPlan));}
      catch { /* Browsers can disable local storage; sending the plan remains available. */ }
    };
    const onVisibility = () => {if (document.visibilityState === 'hidden') flush();};
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {window.removeEventListener('pagehide', flush); document.removeEventListener('visibilitychange', onVisibility);};
  }, [draft, step, furthestStep, submitStatus]);

  const closePlanner = () => {
    try {
      window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({version: 2, draft, step, furthestStep} satisfies StoredPlan));
      setSaveState('saved');
    } catch {setSaveState('idle');}
    setPlannerOpen(false);
  };

  useEffect(() => {
    if (previousStep.current === step && !finished) return;
    previousStep.current = step;
    window.scrollTo({top: 0, left: 0, behavior: 'instant'});
    headingRef.current?.focus({preventScroll: true});
  }, [step, finished]);

  const goToStep = (nextStep: StepId, direction: 'forward' | 'back' | 'edit' = 'forward') => {
    setShowRestored(false);
    const nextIndex = steps.findIndex((item) => item.id === nextStep);
    const nextFurthestStep = direction === 'forward' ? Math.max(furthestStep, nextIndex) : furthestStep;
    if (direction === 'forward') {
      trackEvent('configurator_step_complete', {
        category: 'configurator',
        step,
        stepNumber: stepIndex + 1,
        plannedDevices: plan.plannedDevices,
        planningEstimate: plan.estimatedPrice,
        packagePath: plan.packageName,
      });
      setFurthestStep(nextFurthestStep);
      if (nextStep === 'review') {
        trackEvent('configurator_review_reached', {
          category: 'configurator',
          plannedDevices: plan.plannedDevices,
          packagePath: plan.packageName,
          cameraZones: plan.cameraZones,
        });
      }
    } else {
      trackEvent(direction === 'edit' ? 'configurator_plan_edit' : 'configurator_step_back', {
        category: 'configurator',
        fromStep: step,
        toStep: nextStep,
      });
    }
    if (draft.homeType) {
      try {
        window.localStorage.setItem(PLAN_STORAGE_KEY, JSON.stringify({
          version: 2,
          draft,
          step: nextStep,
          furthestStep: nextFurthestStep,
        } satisfies StoredPlan));
        setSaveState('saved');
      } catch {
        setSaveState('idle');
      }
    }
    if (direction === 'back' && history.state?.fromStep === nextStep) {
      history.back();
      return;
    }
    // A skip-link entry has no step. Avoid re-focusing its fragment on Back.
    const url = new URL(location.href);
    if (url.hash === '#configurator-content') url.hash = '';
    if (history.state?.plannerStep !== step || url.href !== location.href) {
      history.replaceState({...history.state, plannerStep: step}, '', url);
    }
    history.pushState({plannerStep: nextStep, fromStep: step}, '', location.href);
    setSubmitStatus('idle');
    setStep(nextStep);
  };

  const next = () => {
    const nextStep = steps[stepIndex + 1]?.id;
    if (nextStep) goToStep(nextStep);
  };

  const back = () => {
    const previousStep = steps[stepIndex - 1]?.id;
    if (previousStep) goToStep(previousStep, 'back');
  };

  const updateHomeType = (homeType: Exclude<HomeType, ''>) => {
    setDraft((current) => withRecommendation({...current, homeType}));
    setShowRestored(false);
    trackEvent('configurator_home_type_selected', {category: 'configurator', homeType});
  };

  const updateProfileCount = (key: 'bedrooms' | 'levels', value: number) => {
    setDraft((current) => withRecommendation({...current, [key]: value}));
  };

  const chooseGuidedPlan = () => {
    setDraft(current => withRecommendation({...current, planMode: 'guided', goals: []}));
    trackEvent('configurator_recommend_for_me', {category: 'configurator'});
  };

  const toggleGoal = (goal: GoalId) => {
    setDraft(current => {
      const selected = current.planMode === 'guided' ? coreGoals : current.goals;
      const goals = selected.includes(goal) ? selected.filter(item => item !== goal) : [...selected, goal];
      return withRecommendation({...current, planMode: 'selected', goals});
    });
    trackEvent('configurator_goal_toggled', {category: 'configurator', goal});
  };

  const changeKit = (kit: Kit) => {
    setDraft(current => selectKit(current, kit));
    kitDialog.current?.close();
    trackEvent('configurator_kit_selected', {category: 'configurator', kit});
  };

  const updateCameraCoverage = (coverage: Exclude<CameraCoverage, 'none'>, zones: number) => {
    setDraft(current => current.cameraCoverage === coverage ? current : {...current, cameraCoverage: coverage, cameraZones: zones});
    trackEvent('configurator_camera_coverage_selected', {category: 'configurator', coverage});
  };

  const updateScopeCount = (key: ScopeKey | 'cameraZones', value: number) => {
    setDraft(current => editCount(current, key, value));
  };

  const resetScope = () => {
    setDraft(resetCounts);
    trackEvent('configurator_scope_reset', {category: 'configurator'});
  };

  const resetPlan = () => {
    if (!resetArmed) {
      setResetArmed(true);
      window.setTimeout(() => setResetArmed(false), 4000);
      return;
    }
    try {window.localStorage.removeItem(PLAN_STORAGE_KEY);} catch { /* Storage is optional. */ }
    setDraft(selectKit(initialDraft, plan.kit));
    setSubmitStatus('idle');
    requestRef.current = undefined;
    setRequestRecord(undefined);
    history.replaceState({plannerStep: 'home'}, '', location.href);
    setStep('home');
    setFurthestStep(0);
    setContact(initialContact);
    setShowRestored(false);
    setSaveState('idle');
    setResetArmed(false);
    trackEvent('configurator_plan_reset', {category: 'configurator'});
  };

  const updateContact = (key: keyof ContactInput, value: string) => {
    setSubmitStatus('idle');
    setContact((current) => ({...current, [key]: value}));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submittingRef.current || finished) return;
    if (draft.shared && !new FormData(event.currentTarget).has('approvePlan')) return;
    if (preview) {
      setSubmitStatus('preview');
      return;
    }
    const homeLabel = draft.homeType ? homeTypeLabels[draft.homeType] : 'Unknown home';
    const goals = [...plan.effectiveGoals.map(goal => goalLabels[goal]), ...(plan.cameraZones ? ['Exterior camera coverage'] : [])].join(', ');
    const payload: Record<string, string | number> = {
      subject: 'Tara Home: ' + plan.packageName + ' consultation',
      name: contact.name.trim(),
      email: contact.email.trim(),
      ...(contact.phone.trim() && {phone: contact.phone.trim()}),
      zipCode: contact.zipCode.trim(),
      _gotcha: String(new FormData(event.currentTarget).get('_gotcha') || ''),
      message: contact.message.trim() || 'Please review my ' + plan.packageName + ' plan.',
      ...(plan.countsChanged && {pricingReview: 'Device counts changed; confirm pricing.'}),
      homeType: homeLabel,
      goals,
      bedrooms: draft.bedrooms,
      rooms: draft.rooms,
      exteriorDoors: draft.exteriorDoors,
      windows: draft.windows,
      smartLights: draft.smartLights,
      thermostats: draft.thermostats,
      doorbells: draft.doorbells,
      presenceZones: draft.presenceZones,
      levels: draft.levels,
      cameraCoverage: draft.cameraCoverage,
      cameraZones: plan.cameraZones,
      ...(draft.notes.trim() && {listingNotes: draft.notes.trim()}),
      localServer: 1,
      plannedDevices: plan.plannedDevices,
      packagePath: plan.packageName,
      planningEstimate: plan.price,
      ...(draft.placement.items.length ? {placementPlan: placementSubmission(draft.placement)} : {}),
    };
    try {
      const request = preparePlanRequest(payload, requestRef.current);
      requestRef.current = request;
      setRequestRecord(request);
      if ((event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'email') {
        setSubmitStatus('email');
        return;
      }
      submittingRef.current = true;
      setSubmitStatus('submitting');
      trackDelivery('configurator_submit_started', {
        category: 'configurator',
        packagePath: plan.packageName,
        plannedDevices: plan.plannedDevices,
        planningEstimate: plan.estimatedPrice,
      });
      setProviderSubmissionId(undefined);
      const result = await deliverPlan(request);
      setProviderSubmissionId(result.providerSubmissionId);
      setSubmitStatus('success');
      try {window.localStorage.removeItem(PLAN_STORAGE_KEY);} catch { /* An accepted inquiry must not appear to have failed. */ }
      trackDelivery('configurator_submit_success', {
        category: 'conversion',
        packagePath: plan.packageName,
        plannedDevices: plan.plannedDevices,
        planningEstimate: plan.estimatedPrice,
      });
    } catch (error) {
      setSubmitStatus('error');
      const reason = error instanceof PlanDeliveryError ? error.reason : 'network';
      setDeliveryFailure(reason);
      trackDelivery('configurator_submit_error', {category: 'configurator', packagePath: plan.packageName, reason});
    } finally {
      submittingRef.current = false;
    }
  };

  const downloadRequest = () => {
    if (!requestRecord) return;
    const url = URL.createObjectURL(new Blob([planRequestCopy(requestRecord, submitStatus === 'success', providerSubmissionId)], {type: 'application/json'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${requestRecord.reference}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const mail = requestRecord && emailDraft(requestRecord);
  const requestActions = requestRecord && mail && (
    <div className="tara-cfg-request-record" data-analytics-private>
      <p>Request reference: <strong>{requestRecord.reference}</strong></p>
      {mail.attachCopy && <p>Download the request and attach it to your email to include the full plan.</p>}
      <div className="tara-cfg-request-actions">
        <button type="button" className="tara-cfg-button tara-cfg-button--quiet" onClick={downloadRequest}><Download aria-hidden="true" /> Download request</button>
        <a className="tara-cfg-button tara-cfg-button--quiet" href={mail.href}><Mail aria-hidden="true" /> Email Tara</a>
      </div>
    </div>
  );

  const homeReady = Boolean(draft.homeType);
  const goalsReady = plan.effectiveGoals.length > 0;
  const changeAvailable = !locked && !finished;

  return (
    <div className="tara-configurator">
      <main id="configurator-content" className="tara-cfg-main" tabIndex={-1}>
        <nav className="tara-cfg-progress" aria-label="Home plan progress">
          <ol>
            {steps.map((item, index) => {
              const available = !locked && index <= Math.max(stepIndex, furthestStep) && (index < 2 || goalsReady);
              const complete = index < stepIndex;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    disabled={!available}
                    aria-label={`Step ${index + 1}: ${item.label}`}
                    className={`${index === stepIndex ? 'is-current' : ''} ${complete ? 'is-complete' : ''}`}
                    aria-current={index === stepIndex ? 'step' : undefined}
                    onClick={() => index !== stepIndex && available && goToStep(item.id, 'edit')}
                  >
                    <span>{complete ? <Check aria-hidden="true" /> : index + 1}</span>
                    <strong>{item.shortLabel}</strong>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="tara-cfg-layout">
          <section className="tara-cfg-stage" aria-labelledby="tara-configurator-heading">
            {showRestored && (
              <div className="tara-cfg-restored" role="status">
                <span><CheckCircle2 aria-hidden="true" /> Your saved plan is open.</span>
                <button type="button" onClick={() => setShowRestored(false)} aria-label="Dismiss saved plan message" title="Dismiss"><X /></button>
              </div>
            )}

            {step === 'home' && (
              <>
                <StageHeader eyebrow="Home planner · Step 1 of 5" title="Tell us about your home." body="Choose a home type to start. Room counts shape your plan, not the kit price." headingRef={headingRef} />
                <div className="tara-cfg-choice-grid tara-cfg-choice-grid--home">
                  {homeOptions.map((option) => (
                    <ChoiceButton key={option.id} {...option} selected={draft.homeType === option.id} onClick={() => updateHomeType(option.id)} />
                  ))}
                </div>
                <div className="tara-cfg-profile-counts">
                  <Counter id="tara-bedrooms" label="Bedrooms" helper="Studios can use 0." value={draft.bedrooms} min={0} max={30} onChange={(value) => updateProfileCount('bedrooms', value)} />
                  <Counter id="tara-levels" label="Levels" helper="Finished floors only." value={draft.levels} min={1} max={8} onChange={(value) => updateProfileCount('levels', value)} />
                </div>
                <StageActions showBack={false} onBack={back} onContinue={next} disabled={!homeReady} />
              </>
            )}

            {step === 'goals' && (
              <>
                <StageHeader eyebrow="Home planner · Step 2 of 5" title="What matters most?" body="Start with Tara’s recommendations or choose your priorities." headingRef={headingRef} />
                <button type="button" className={`tara-cfg-guided ${draft.planMode === 'guided' ? 'is-selected' : ''}`} onClick={chooseGuidedPlan} aria-pressed={draft.planMode === 'guided'}>
                  <span className="tara-cfg-choice-icon" aria-hidden="true"><WandSparkles /></span>
                  <span><strong>Recommend the core system for me</strong><small>Lighting, comfort, entry and presence. Your kit stays the same.</small></span>
                  <span className="tara-cfg-choice-state" aria-hidden="true">{draft.planMode === 'guided' && <Check />}</span>
                </button>
                <div className="tara-cfg-choice-grid tara-cfg-choice-grid--goals">
                  {goalOptions.map((option) => (
                    <ChoiceButton key={option.id} {...option} multiple selected={plan.effectiveGoals.includes(option.id)} onClick={() => toggleGoal(option.id)} />
                  ))}
                </div>
                <button type="button" className="tara-cfg-camera-switch" onClick={() => changeKit(plan.kit === 'camera' ? 'ai' : 'camera')}>
                  <Camera aria-hidden="true" />
                  <span><strong>Exterior camera coverage</strong>
                    <small>{plan.kit === 'camera'
                      ? 'Included. Remove cameras to switch to the AI Kit at $4,999 flat.'
                      : 'Add cameras to switch to the AI + Camera Kit at $9,999 flat. Your priorities stay the same.'}</small>
                  </span>
                  {plan.kit === 'camera' ? <Minus aria-hidden="true" /> : <Plus aria-hidden="true" />}
                </button>
                {plan.kit === 'camera' && (
                  <fieldset className="tara-cfg-camera-coverage">
                    <legend>How much exterior camera coverage?</legend>
                    <p>Zones describe areas to cover, not a confirmed number of cameras.</p>
                    <div className="tara-cfg-camera-options">
                      {cameraOptions.map((option) => (
                        <button key={option.id} type="button" className={draft.cameraCoverage === option.id ? 'is-selected' : ''} onClick={() => updateCameraCoverage(option.id, option.zones)} aria-pressed={draft.cameraCoverage === option.id}>
                          <strong>{option.title}</strong><small>{option.body}</small>
                        </button>
                      ))}
                    </div>
                    {draft.cameraCoverage === 'custom' && (
                      <Counter id="tara-camera-zones" label="Named camera zones" value={draft.cameraZones} min={1} max={40} onChange={(value) => updateScopeCount('cameraZones', value)} />
                    )}
                  </fieldset>
                )}
                {!goalsReady && <p className="tara-cfg-required-note">Choose at least one priority, or let Tara recommend the core system.</p>}
                <StageActions showBack onBack={back} onContinue={next} disabled={!goalsReady} />
              </>
            )}

            {step === 'scope' && (
              <>
                <StageHeader eyebrow="Home planner · Step 3 of 5" title="Plan your equipment." body="These counts help us check fit. Edits stay in place when you change your home or priorities. Custom or professional work requires review." headingRef={headingRef} />
                <div className="tara-cfg-scope-summary" aria-label="Planned equipment count">
                  {plan.rows.map(([label, value]) => (
                    <div key={label} className={value === 0 ? 'is-zero' : ''}><span>{label}</span><strong>{value}</strong></div>
                  ))}
                  <div className="tara-cfg-scope-total"><span>Planned devices</span><strong>{plan.plannedDevices}</strong></div>
                </div>
                <details className="tara-cfg-exact">
                  <summary><span><LampDesk aria-hidden="true" /> Edit exact device counts</span><ChevronDown aria-hidden="true" /></summary>
                  <div className="tara-cfg-exact-inner">
                    <div className="tara-cfg-exact-head">
                      <p>Restore the suggested counts for this kit{plan.kit === 'camera' ? ', including two camera zones' : ''}.</p>
                      <button type="button" onClick={resetScope}><RotateCcw aria-hidden="true" /> Restore recommendation</button>
                    </div>
                    <div className="tara-cfg-counter-list">
                      {scopeItems.map(({key: countKey, ...item}) => (
                        <Counter key={countKey} id={`tara-scope-${countKey}`} {...item} value={draft[countKey]} onChange={(value) => updateScopeCount(countKey, value)} />
                      ))}
                      {draft.cameraCoverage !== 'none' && (
                        <Counter id="tara-scope-cameraZones" label="Camera zones" helper="Driveway, package area, side gate, yard, or another named zone." value={draft.cameraZones} min={1} max={40} onChange={(value) => updateScopeCount('cameraZones', value)} />
                      )}
                    </div>
                  </div>
                </details>
                <section className="tara-cfg-placement-entry" aria-labelledby="tara-placement-entry-title">
                  <div><h2 id="tara-placement-entry-title">Placement plan <small>Optional</small></h2>
                    <p>{draft.placement.items.length ? mapped.rooms + ' rooms, ' + mapped.windows + ' windows, ' + mapped.doors + ' doors, ' + mapped.devices + ' devices placed.' : 'Sketch rooms and place devices. Floor-plan images stay on this device.'}</p></div>
                  <button type="button" className="tara-cfg-button tara-cfg-button--quiet" disabled={plannerLoading} onClick={() => void openPlanner()}><Map aria-hidden="true" />{plannerLoading ? 'Opening map' : 'Open placement map'}</button>
                  {plannerError && <p className="tara-cfg-error" role="alert">{plannerError}</p>}
                </section>
                <label className="tara-cfg-notes">
                  <span>Home notes <small>Optional</small></span>
                  <textarea value={draft.notes} onChange={(event) => setDraft((current) => ({...current, notes: event.target.value}))} placeholder="Example: detached garage, side gate, two HVAC zones, or devices you already own." />
                </label>
                <StageActions showBack onBack={back} onContinue={next} continueLabel="Review my plan" />
              </>
            )}

            {step === 'review' && (
              <>
                <StageHeader eyebrow="Home planner · Step 4 of 5" title="Review your plan." body="Check the details below. This is a request for review, not an order." headingRef={headingRef} />
                <div className="tara-cfg-review-package">
                  <div>
                    <span>Your kit</span>
                    <h2>{plan.packageName}</h2>
                    <p><strong>{plan.price}{plan.countsChanged ? '*' : ' flat'}</strong></p>
                    <p>{plan.countsChanged ? priceNotice : 'Custom or professional work requires separate review.'}</p>
                  </div>
                  <span className="tara-cfg-review-count"><strong>{plan.plannedDevices}</strong> planned devices</span>
                </div>
                <div className="tara-cfg-review-sections">
                  <section>
                    <header><div><span>Home</span><h2>{draft.homeType ? homeTypeLabels[draft.homeType] : 'Home profile'}</h2></div><button type="button" aria-label="Change home" onClick={() => goToStep('home', 'edit')}>Change</button></header>
                    <p>{draft.bedrooms} {draft.bedrooms === 1 ? 'bedroom' : 'bedrooms'} · {draft.levels} {draft.levels === 1 ? 'level' : 'levels'} · about {draft.rooms} planned spaces</p>
                  </section>
                  <section>
                    <header><div><span>Priorities</span><h2>{draft.planMode === 'guided' ? 'Tara core recommendation' : `${plan.effectiveGoals.length + Number(plan.cameraZones > 0)} selected`}</h2></div><button type="button" aria-label="Change goals" onClick={() => goToStep('goals', 'edit')}>Change</button></header>
                    <ul>{plan.effectiveGoals.map((goal) => <li key={goal}><Check aria-hidden="true" /> {goalLabels[goal]}</li>)}
                      {plan.cameraZones > 0 && <li><Check aria-hidden="true" /> Exterior camera coverage</li>}
                    </ul>
                  </section>
                  <section>
                    <header><div><span>Equipment</span><h2>Planned device counts</h2></div><button type="button" aria-label="Change scope" onClick={() => goToStep('scope', 'edit')}>Change</button></header>
                    <div className="tara-cfg-review-rows">{plan.rows.map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
                  </section>
                </div>
                {draft.notes && <p className="tara-cfg-review-notes" data-analytics-private><strong>Home notes</strong><br />{draft.notes}</p>}
                {draft.placement.items.length > 0 && <section className="tara-cfg-placement-entry"><div><h2>Placement plan</h2><p>{mapped.rooms} rooms, {mapped.windows} windows, {mapped.doors} doors, {mapped.devices} devices placed, including {mapped.cameras} cameras and {mapped.presence} presence sensors. Plan: {plan.cameraZones} camera zones and {draft.presenceZones} presence zones. Other placements need review.</p></div><button type="button" className="tara-cfg-button tara-cfg-button--quiet" disabled={plannerLoading} onClick={() => void openPlanner()}><Map aria-hidden="true" /> Review map</button>{plannerError && <p role="alert">{plannerError}</p>}</section>}
                <StageActions showBack onBack={back} onContinue={next} continueLabel="Continue to contact" />
              </>
            )}

            {step === 'contact' && !finished && (
              <>
                <StageHeader eyebrow="Home planner · Step 5 of 5" title={preview ? 'Preview your request.' : 'How can we reach you?'} body={preview ? 'Private preview only. Use sample details. No request or contact information will be sent.' : 'Tara Home will follow up to review your equipment and installation needs.'} headingRef={headingRef} />
                <form className="tara-cfg-contact-form" autoComplete={preview ? "off" : "on"} data-analytics-private onSubmit={handleSubmit} data-analytics="tara-configurator-v2">
                  <div className="tara-cfg-field-grid">
                    <label><span>Name</span><input name="name" autoComplete="name" value={contact.name} onChange={(event) => updateContact('name', event.target.value)} required /></label>
                    <label><span>Email</span><input name="email" type="email" autoComplete="email" value={contact.email} onChange={(event) => updateContact('email', event.target.value)} required /></label>
                    <label><span>ZIP / postal code</span><input name="zipCode" autoComplete="postal-code" value={contact.zipCode} onChange={(event) => updateContact('zipCode', event.target.value)} required /></label>
                    <label><span>Phone <small>Optional</small></span><input name="phone" type="tel" autoComplete="tel" value={contact.phone} onChange={(event) => updateContact('phone', event.target.value)} /></label>
                  </div>
                  <label className="tara-cfg-message"><span>Anything Tara should know? <small>Optional</small></span><textarea name="message" value={contact.message} onChange={(event) => updateContact('message', event.target.value)} placeholder="Timing, existing devices, install questions, or what you want the home to handle first." /></label>
                  {draft.shared && <label className="tara-cfg-approval">
                    <input type="checkbox" name="approvePlan" required autoComplete="off" />
                    <span>{preview ? 'I reviewed this sample plan.' : 'I reviewed this plan and want Tara Home to contact me about a quote.'}</span>
                  </label>}
                  <input className="tara-cfg-honeypot" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                  <div className="tara-cfg-contact-trust">
                    <Check aria-hidden="true" /><span>No checkout or commitment. Read the <a href="/privacy/">Privacy Policy</a>.</span>
                  </div>
                  {draft.placement.items.length > 0 && <p className="tara-cfg-placement-privacy">{preview ? 'Room names, dimensions and placements stay local in preview.' : 'Room names, dimensions and placements will be sent with this plan.'} Uploaded floor-plan images stay on this device.</p>}
                  {submitStatus === 'email' && <>
                    <p role="status">Nothing has been sent. Select Email Tara, then send your draft to hello@tarahome.ai from your mail app.</p>
                    {requestActions}
                  </>}
                  {submitStatus === 'error' && deliveryFailure === 'blocked' && <>
                    <p className="tara-cfg-error" role="alert">The form could not accept this request. Email your plan directly to hello@tarahome.ai instead.</p>
                    {requestActions}
                  </>}
                  {submitStatus === 'error' && deliveryFailure !== 'blocked' && <>
                    <p className="tara-cfg-error" role="alert">{deliveryFailure === 'rate_limit' ? 'The form service is limiting requests. Please wait before trying again, or email Tara.' : 'We could not confirm receipt. Your plan is still here. The request may have reached us; keep the reference below when retrying or emailing Tara.'}</p>
                    {requestActions}
                  </>}
                  <div className="tara-cfg-stage-actions">
                    <button type="button" className="tara-cfg-button tara-cfg-button--quiet" disabled={locked} onClick={back}><ArrowLeft aria-hidden="true" /> Back</button>
                    <button type="submit" className="tara-cfg-button tara-cfg-button--primary" disabled={submitStatus === 'submitting'}>
                      {submitStatus === 'submitting' ? 'Sending plan' : preview ? 'Finish preview' : 'Send my plan'} {preview ? <Check aria-hidden="true" /> : <Send aria-hidden="true" />}
                    </button>
                  </div>
                  {!preview && submitStatus === 'idle' && <button type="submit" value="email" className="tara-cfg-direct"><Mail aria-hidden="true" /> Use my email app instead</button>}
                </form>
              </>
            )}

            {step === 'contact' && submitStatus === 'preview' && (
              <section className="tara-cfg-success" aria-live="polite">
                <CheckCircle2 aria-hidden="true" />
                <p>Private preview</p>
                <h1 id="tara-configurator-heading" ref={headingRef} tabIndex={-1}>Preview complete.</h1>
                <div>Nothing was sent to Tara Home. No request was placed and no payment was taken.</div>
                <button type="button" className="tara-cfg-button tara-cfg-button--primary" onClick={back}><ArrowLeft aria-hidden="true" /> Back to review</button>
              </section>
            )}

            {step === 'contact' && submitStatus === 'success' && (
              <section className="tara-cfg-success" aria-live="polite">
                <span><CheckCircle2 aria-hidden="true" /></span>
                <p>Home plan</p>
                <h1 id="tara-configurator-heading" ref={headingRef} tabIndex={-1}>Request submitted.</h1>
                <div>The form service accepted your plan. This is not an order. If you don’t hear back, email hello@tarahome.ai with the reference below.</div>
                {requestActions}
                <a href="/" className="tara-cfg-button tara-cfg-button--primary">Return to Tara <ArrowRight aria-hidden="true" /></a>
              </section>
            )}
            {draft.homeType && !locked && (
              <div className="tara-cfg-draft">
                <span><LockKeyhole aria-hidden="true" /> {saveState === 'saving' ? 'Saving draft' : saveState === 'saved' ? 'Draft saved on this device' : 'Draft not saved'}</span>
                <button type="button" onClick={resetPlan}><RotateCcw aria-hidden="true" /> {resetArmed ? 'Confirm reset' : 'Start over'}</button>
              </div>
            )}
          </section>
          <aside className="tara-cfg-plan-preview" aria-label="Current plan preview">
            <img src="/assets/images/real/real-living-room-fireplace-900.webp" width="900" height="600" alt="" />
            <div className="tara-cfg-estimate">
              <div className="tara-cfg-preview-price" aria-live="polite" aria-atomic="true">
                <span>Kit estimate</span>
                <h2>{plan.packageName}</h2>
                <div><strong key={plan.kit}>{plan.price}{plan.countsChanged && '*'}</strong>{!plan.countsChanged && ' flat'}</div>
              </div>
              {changeAvailable && <button type="button" aria-haspopup="dialog" onClick={() => kitDialog.current?.showModal()}>Change kit <ChevronDown aria-hidden="true" /></button>}
              {plan.countsChanged && <p className="tara-cfg-price-note" role="status">{priceNotice}</p>}
            </div>
            <div className="tara-cfg-preview-details">
              {draft.homeType && <dl>
                <div><dt>Home</dt><dd>{draft.bedrooms} bed · {draft.levels} {draft.levels === 1 ? 'level' : 'levels'}</dd></div>
                <div><dt>Planned devices</dt><dd>{plan.plannedDevices}</dd></div>
                <div><dt>Camera zones</dt><dd>{plan.cameraZones || 'None'}</dd></div>
              </dl>}
              <p>{plan.kit === 'camera' ? 'Everything in the AI Kit, plus exterior camera coverage.' : 'Local server, lighting, comfort, entry and presence. No exterior cameras.'}</p>
              <p>Custom or professional work requires separate review.</p>
            </div>
          </aside>
        </div>
        {pendingHash && <dialog ref={planDialog} className="tara-cfg-kits" aria-labelledby="shared-heading" onCancel={dismissPlan}>
          <div>
            <h2 id="shared-heading">{incoming ? 'Open shared plan?' : 'Invalid plan link'}</h2>
            <button type="button" aria-label="Close shared plan" onClick={dismissPlan}><X /></button>
          </div>
          {incoming?.homeType && sharedPlan ? <>
            <p>{homeTypeLabels[incoming.homeType]} · {incoming.bedrooms} bedrooms · {incoming.levels} {incoming.levels === 1 ? 'level' : 'levels'}</p>
            <p>{sharedPlan.packageName} · {usdFormatter.format(sharedPlan.estimatedPrice)}{sharedPlan.countsChanged ? '* (quantities need review)' : ''}</p>
            <p>{draft.homeType && !finished && <strong>Opening replaces your current draft, including unsent contact details. </strong>}You can change the details before requesting a quote. Opening a plan sends nothing.</p>
            <footer className="tara-cfg-stage-actions">
              <button type="button" className="tara-cfg-button tara-cfg-button--quiet" onClick={dismissPlan}>Cancel</button>
              <button type="button" className="tara-cfg-button tara-cfg-button--primary" onClick={() => {
                dismissPlan();
                requestRef.current = undefined;
                setRequestRecord(undefined);
                setProviderSubmissionId(undefined);
                setSubmitStatus('idle');
                setContact(initialContact);
                setPlannerOpen(false);
                setResetArmed(false);
                kitDialog.current?.close();
                setDraft({...initialDraft, ...incoming, shared: true});
                setStep('review');
                setFurthestStep(3);
                setShowRestored(false);
              }}>{draft.homeType && !finished ? 'Replace draft' : 'Review plan'} <ArrowRight aria-hidden="true" /></button>
            </footer>
          </> : <p>This link has missing or unsupported details. Your draft is unchanged. Close this message to use the planner.</p>}
        </dialog>}
        <dialog ref={kitDialog} className="tara-cfg-kits" aria-labelledby="kit-heading">
          <div>
            <h2 id="kit-heading">Choose your kit</h2>
            <button type="button" onClick={() => kitDialog.current?.close()} aria-label="Close kit selection" title="Close"><X /></button>
          </div>
          <p>Switching keeps your home, priorities, device edits and map. Only exterior camera coverage changes.</p>
          {(['ai', 'camera'] as const).map(kit => (
            <ChoiceButton key={kit} selected={kit === plan.kit} onClick={() => changeKit(kit)} Icon={kit === 'camera' ? Camera : House}
              title={`${kits[kit].name} · ${usdFormatter.format(kits[kit].price)} flat`}
              body={kit === 'camera' ? 'Everything in the AI Kit plus exterior cameras.' : 'Local AI and home automation without exterior cameras.'} />
          ))}
          <p>Custom or professional work requires separate review.</p>
        </dialog>
      </main>
      {plannerOpen && Planner && <Planner value={draft.placement} onChange={placement => setDraft(current => ({...current, placement}))}
        levels={draft.levels} cameraZones={plan.cameraZones} presenceZones={draft.presenceZones} countsChanged={plan.countsChanged} saveState={saveState}
        onApplyCounts={(cameras, presence) => setDraft(current => applyMapCounts(current, cameras, presence))}
        onClose={closePlanner} />}
    </div>
  );
}
