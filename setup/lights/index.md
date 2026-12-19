[Setup & support](https://tarahome.ai/setup/) / Lights

# Group two reading lamps

Make one control for two lamps that already work in Home Assistant. The rest of the room keeps its own controls.

[Before you start](https://tarahome.ai/setup/lights/#prep)

[Troubleshooting](https://tarahome.ai/setup/lights/#help)

## Before you start

-   Two nonessential lamps you can control separately in Home Assistant. Leave stair, exit and other essential lighting out of the group.
-   Access to Helpers in your home’s settings. If your kit already has a reading group, check its members before creating another.

Step 1 of 4

## Match each control to a lamp

Leave another light on. From your Home Assistant dashboard, turn one reading lamp off and on, then repeat with the other. Write down the name that controls each lamp.

If a control changes the whole room, find the individual lamp first. A room is called an **area**; it may include ceiling lights and more.

Step 2 of 4

## Make a Reading lamps group

Open **Settings → Devices & services → Helpers**. Choose **Create helper → Group → Light group**.

Name it **Reading lamps**. Select only the two individual lamp controls you just checked. Leave **All entities** off and save. With this setting, the group reports on if either lamp is on.

Step 3 of 4

## Check the room, not just the app

Open the new group control from Helpers. Turn it on, then off. Both lamps should follow and the ceiling light should stay as it was. Try one lamp separately to make sure its own control still works.

If both lamps support dimming, try a comfortable level on the group. Return the lights to their usual settings when done.

Step 4 of 4

## Choose the smaller target

For a reading button or routine, select **Reading lamps**, not the whole living room. Keep the room available for a separate all-lights action. To change the pair later, edit the helper’s member list.

## Troubleshooting

**One lamp is missing from the list.**

Check its individual control. A plug may appear as a switch instead of a light. Do not add an unidentified plug or appliance. Ask support to check the lamp setup.

**The ceiling light changes too.**

Check that you selected the group rather than the area. Open the helper options and remove any unintended members. Check whether a separate routine also controls the ceiling light.

**The group says on, but one lamp is dark.**

The default group status means at least one light is on. Check the dark lamp from its own control and look for an unavailable status before editing the group.

Still stuck? [Email Tara Home](mailto:hello@tarahome.ai?subject=Tara%20Home%3A%20Lights%20setup) with the step name only. Leave out passwords, device IDs and personal details.

More on [light groups and room controls](https://tarahome.ai/blog/home-assistant-light-group-vs-area/).

[All setup guides](https://tarahome.ai/setup/)

[Next: Play music in one room](https://tarahome.ai/setup/music/)

[Original page](https://tarahome.ai/setup/lights/)
