import {kits} from '../configurator-source/app/components/home-plan.ts';

const options = [
  {
    slug: 'alexa', name: 'Amazon Alexa', photo: 'lamp',
    intro: 'If you forget one lamp at bedtime, start with Alexa. If several rooms need new controls, compare the equipment as well as the voice assistant.',
    source: 'https://developer.amazon.com/en-US/blogs/alexa/device-makers/2020/12/Enable-Alexa-to-Proactively-Act-on-Hunches',
    reference: 'Amazon on Alexa Hunches',
    sections: [
      ['What happens to the lamp?', 'Amazon describes a feature called Hunches. When the light is still on and Alexa thinks you are asleep, it can suggest turning it off. You can opt into automatic actions for supported devices. Check availability in your Alexa app and confirm that the lamp reports its state.'],
      ['Where Tara differs', 'Tara looks at events on the home server. For example, it can notice that you turn off the downstairs lights around the same time most nights. It proposes a routine for you to review. If Friday nights run later, ask Tara by voice to change the schedule, then review the change.'],
      ['Try one night first', 'Leave a nonessential lamp on and see what your current setup suggests. If it solves the problem, keep it. If you also want a room to stay lit while someone reads quietly, include presence sensors in your plan. Check the exact bulbs and switches before buying replacements.'],
    ],
  },
  {
    slug: 'google-home', name: 'Google Home', photo: 'evening',
    intro: 'Try a porch light that comes on when the door opens after dark. The useful question is who writes the rule and how you change it.',
    source: 'https://support.google.com/googlehome/answer/17073749?hl=en',
    reference: 'Google Home automation editor and Help me create',
    sections: [
      ['Write the rule in Google Home', 'The Google Home editor lets you choose a starter, conditions and actions. With compatible devices, try the door opening as the starter, a time window as the condition and the porch light as the action. Google lists Help me create, which drafts an automation from a description, as a Google Home Premium feature.'],
      ['Let Tara look for the routine', 'Tara can spot the sequence of door and light events locally and suggest a routine. You review it before it runs. You can also ask Tara to change the duration by voice. Core Tara routines have no required monthly fee.'],
      ['Check the evening exception', 'Try arriving before dark as well as after dark. Does the light stay off when it should? If your existing setup passes both tests, you may only need a new rule. For a kit, bring the model numbers of the door sensor and light so Tara can check local control.'],
    ],
  },
  {
    slug: 'apple-home', name: 'Apple Home', photo: 'speaker',
    intro: 'A movie scene might dim two lamps and close a shade. Start by checking which accessories your family can already control in the Home app.',
    source: 'https://support.apple.com/en-us/102313',
    reference: 'Apple on scenes, automations and home hubs',
    sections: [
      ['Start with a scene', 'In Apple Home, a scene applies several accessory settings together. With a home hub, automations can trigger scenes or accessories based on time, location or a sensor. If the lamps and shade are already in Home, try a scene before buying another system.'],
      ['What the Tara kit adds', 'Tara supplies a configured local server and a plan for lights, presence sensors and other rooms. Instead of guessing when to dim the lights, you can review routines suggested from repeated actions or ask for one by voice. The kit does not automatically bring every Apple Home accessory into Tara.'],
      ['Check what stays', 'List each accessory, its bridge and the controls you want to keep. Ask whether each model can work with Tara while the family still uses Apple Home. If only one person can operate the scene, settle account access before adding more rooms.'],
    ],
  },
  {
    slug: 'professional-automation', name: 'professional automation', photo: 'network',
    intro: 'For a room with hidden speakers, the installation work can matter more than the app. Compare a configured Tara kit with a written proposal from an integrator.',
    source: 'https://docs.control4.com/docs/product/smart-home-buyers-guide/brochure/english/latest/smart-home-buyers-guide-brochure-rev-a.pdf#page=20',
    reference: 'Control4 smart home buyer’s guide (PDF)',
    sections: [
      ['What an integrator can plan', 'Control4 describes a process in which a professional discusses the project and prepares a proposal for the home. For a theater, ask who designs the speaker layout, routes cable, programs the remote and tests every input. A proposal should say which of those tasks the installer will actually handle.'],
      ['What you do with Tara', 'Tara prepares the home server, labels rooms and provides a setup plan. You place and power the devices and check the controls in your home. A kit can be a good fit for existing rooms with suitable power and network coverage. Concealed wiring and high camera mounts are separate work.'],
      ['Compare the handoff', 'Ask both providers for the equipment list, installation labor, recurring charges and support terms. Who can edit a routine six months later? Ask to see a change made and tested. If you need one team responsible for construction and commissioning, ask for that scope in writing.'],
    ],
  },
];

const price = key => '$' + kits[key].price.toLocaleString('en-US');
const origin = 'https://tarahome.ai';
const safe = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
const row = item => `<a class="walk-row" href="/compare/${item.slug}/">
          <img src="/assets/images/real/${item.photo}-640.webp" alt="" width="640" height="440" loading="lazy">
          <div><h3>Tara Home vs. ${item.name}</h3><p>${safe(item.intro)}</p></div>
          <span aria-hidden="true">&rarr;</span>
        </a>`;

function comparison(item) {
  const path = item ? '/compare/' + item.slug + '/' : '/compare/';
  const title = item ? 'Tara Home vs. ' + item.name : 'Compare smart home systems';
  const intro = item?.intro ?? 'Start with the equipment you own. A new scene might be enough. For a whole house, compare what you get, who sets it up and how you change it later.';
  const image = '/assets/images/real/' + (item?.photo ?? 'arrival') + '-1000.webp';
  const schema = {
    '@context': 'https://schema.org', '@type': item ? 'Article' : 'CollectionPage',
    name: title, url: origin + path, description: intro, image: origin + image,
    publisher: {'@type': 'Organization', name: 'Tara Home', url: origin + '/'},
    ...(item ? {headline: title, author: {'@type': 'Organization', name: 'Tara Home'}, citation: item.source}
      : {hasPart: options.map(o => ({'@type': 'Article', headline: 'Tara Home vs. ' + o.name, url: origin + '/compare/' + o.slug + '/'}))}),
  };
  const article = item ? `<div class="walk-columns">
        <nav class="walk-outline" aria-label="In this comparison">
          ${item.sections.map(([heading], i) => `<a href="#part-${i + 1}">${heading}</a>`).join('\n          ')}
        </nav>
        <article class="walk-text" aria-label="${title}">
          ${item.sections.map(([heading, copy], i) => `<section id="part-${i + 1}">
            <h2>${heading}</h2>
            <p>${safe(copy)}</p>
            ${i === 0 ? `<p>Source: <a href="${item.source}">${item.reference}</a>.</p>` : ''}
          </section>`).join('\n          ')}
        </article>
      </div>` : '';
  return [path, `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}${item ? '' : ' | Tara Home'}</title>
  <meta name="description" content="${safe(intro)}">
  <meta name="referrer" content="no-referrer">
  <link rel="canonical" href="${origin + path}">
  <meta property="og:type" content="${item ? 'article' : 'website'}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${safe(intro)}">
  <meta property="og:url" content="${origin + path}">
  <meta property="og:image" content="${origin + image}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="icon" href="/favicon.ico">
  <link rel="stylesheet" href="/assets/tara-shell.css">
  <link rel="stylesheet" href="/assets/walkthrough-guides.css">
  <script defer src="/assets/tara-shell.js"></script>
  <script type="application/ld+json">${JSON.stringify(schema, null, 2)}</script>
</head>
<body class="walk-page" id="top">
  <div data-tara-header></div>
  <main class="walk" id="main">
    <div class="walk-width">
      <div class="walk-hero">
        <div>
          <p class="walk-crumb"><a href="/guides/">Buying guides</a> / ${item ? '<a href="/compare/">Comparisons</a>' : 'Comparisons'}</p>
          <h1>${title}</h1>
          <p class="walk-lead">${safe(intro)}</p>
        </div>
        <img class="walk-cover" src="${image}" width="1000" height="660" alt="" fetchpriority="high">
      </div>
      ${article}
      <section class="walk-library">
        <h2>${item ? 'Other comparisons' : 'What are you considering?'}</h2>
        <div>${options.filter(o => o !== item).map(row).join('\n        ')}</div>
      </section>
    </div>
    <section class="walk-band"><div class="walk-width walk-pair">
      <div>
        <h2>What does Tara cost?</h2>
        <p>AI Kit <strong>${price('ai')}</strong> or AI + Camera Kit <strong>${price('camera')}</strong> (USD).</p>
        <p>Both include the local server. Changes to device counts and professional installation require separate review.</p>
      </div>
      <div class="walk-actions">
        <a class="walk-action" href="/configurator/">Plan my home <span aria-hidden="true">&rarr;</span></a>
        <a href="/#pricing">See what’s included</a>
      </div>
    </div></section>
  </main>
  <div data-tara-footer></div>
</body>
</html>
`.replace(/^ +$/gm, '')];
}

export const comparisons = new Map([comparison(), ...options.map(comparison)]);
