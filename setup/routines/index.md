[Setup & support](https://tarahome.ai/setup/) / Routines

# Make a dinner lighting routine

Save the lighting you like as a scene in Home Assistant. Start it yourself for a few evenings before deciding whether to put it on a timer.

[Before you start](https://tarahome.ai/setup/routines/#prep)

[Troubleshooting](https://tarahome.ai/setup/routines/#help)

## Before you start

-   Two dimmable lamps you have checked individually in Home Assistant. Use lamps you can change while watching them, never essential path or exit lights.
-   Permission to edit scenes and automations. Note the current brightness so you can put it back.

Step 1 of 4

## Set the table lights

Go to **Settings → Automations & scenes → Scenes**. Create a scene named **Dinner lights**. Select just the two individual lamps.

Set the table light to 40% and a side lamp to 15% as a starting point. The lights may change while you edit. Adjust for the room, then save.

Step 2 of 4

## Check the saved look

Change one lamp with its ordinary control. Activate **Dinner lights** from Scenes. Watch both lamps return to the saved levels and check that nothing else changes.

Use the individual controls to restore your previous lighting. A scene applies a setting once; it has no off switch. You can stop here for a manual dinner routine.

Step 3 of 4

## Optional: run it at dinner

For a daily routine, open **Settings → Automations & scenes → Automations**. Create an empty automation. Set a **Time** trigger a few minutes ahead for the first test.

Add a **Scene: Activate** action and choose **Dinner lights**. Check the target, name the automation **Dinner schedule** and save. A time alone runs daily, including when you are away.

Step 4 of 4

## Decide when to keep it

Check that the new automation is enabled. Stay in the room and wait for the test time. Confirm the result, then disable **Dinner schedule** in Automations. Restore the lamps with their usual controls.

If a daily change suits everyone, edit the trigger to your dinner time, save and enable it again. Otherwise leave the schedule disabled. The scene is still available by hand.

## Troubleshooting

**The lights change while I edit.**

Scene editing can affect real devices. Check that the right lamps are selected, finish or exit the editor and restore your usual levels.

**The scene works but the schedule did not run.**

Check the automation is enabled and confirm the time and home time zone. Check its traces for the last trigger and action. Running the action manually does not test the clock.

**Disabling the routine left the lights dim.**

Disabling prevents future runs. It does not reverse earlier changes. Use the ordinary lamp controls or activate a separate everyday scene.

Still stuck? [Email Tara Home](mailto:hello@tarahome.ai?subject=Tara%20Home%3A%20Routines%20setup) with the step name only. Leave out passwords, device IDs and personal details.

More on [scenes, scripts and shared routine controls](https://tarahome.ai/blog/home-assistant-scenes-vs-scripts/).

[All setup guides](https://tarahome.ai/setup/)

[Next: Set up an Atom EchoS3R](https://tarahome.ai/setup/voice/)

[Original page](https://tarahome.ai/setup/routines/)
