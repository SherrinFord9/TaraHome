[Setup & support](https://tarahome.ai/setup/) / Music

# Play music in one room

Start with one supported speaker and a familiar station. Confirm playback in Music Assistant, then check the same room in Home Assistant.

[Before you start](https://tarahome.ai/setup/music/#prep)

[Troubleshooting](https://tarahome.ai/setup/music/#help)

## Before you start

-   A running **Music Assistant** server and a supported speaker on the same local network. Music Assistant is separate from Home Assistant.
-   A music source you can use. Online stations need internet and some services require an account.
-   No server yet? Check [Music Assistant setup](https://tarahome.ai/blog/home-assistant-music-assistant-setup/) or ask Tara Home about compatibility before changing your server.

Step 1 of 4

## Find a single room

Open Music Assistant. In **Settings → Providers**, check for a player provider that supports your speaker. A player provider connects the speaker; a music provider supplies the tracks or stations.

Select one idle, ungrouped speaker. Check its room name and lower the volume with a familiar control. Leave other rooms out of this test.

Step 2 of 4

## Try one station

Choose a station from your music source. Check the selected player again, then press play. Listen in the room and make sure no other speakers start.

Stop the station from the player control. If that works, save the station as a favorite so you can repeat the test with the same source.

Step 3 of 4

## Find the same player in Home Assistant

Open **Settings → Devices & services** in Home Assistant. Look for **Music Assistant**. If it is already connected, open it. Otherwise, configure the discovered server or choose **Add integration → Music Assistant** and follow the prompts for your own server.

Look through its controls (called entities) for the room’s **media player**. Confirm the integration and room name; a speaker can have more than one control.

Step 4 of 4

## Stop playback from Home Assistant

Play the same station at low volume in Music Assistant. Open the room player in Home Assistant and check that it shows playback. Use its stop control if available, then listen for silence.

Keep the original speaker control nearby. If your model does not expose stop in Home Assistant, stop playback in Music Assistant before leaving the room.

## Troubleshooting

**The speaker does not appear.**

Check that the player provider supports this model and that the speaker is on the same local network as the server. Guest Wi-Fi can prevent discovery. Do not reset the speaker.

**I see two players with the same name.**

Open the controls under the Music Assistant integration. Use that version for this test. Keep the other integration in place; existing routines may rely on it.

**The station looks active but I hear nothing.**

Stop playback before adjusting volume. Check mute and the selected room. Try a second known station on the same speaker, then test the original source in Music Assistant.

Still stuck? [Email Tara Home](mailto:hello@tarahome.ai?subject=Tara%20Home%3A%20Music%20setup) with the step name only. Leave out passwords, device IDs and personal details.

Next: [make a kitchen radio button](https://tarahome.ai/blog/home-assistant-music-assistant-setup/).

[All setup guides](https://tarahome.ai/setup/)

[Next: Make a dinner lighting routine](https://tarahome.ai/setup/routines/)

[Original page](https://tarahome.ai/setup/music/)
