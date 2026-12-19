[Setup & support](https://tarahome.ai/setup/) / Voice

# Set up an Atom EchoS3R

Connect a new Echo to your Tara home server and install Tara Voice from Home Assistant on your phone. No laptop needed.

[Check your device](https://tarahome.ai/setup/voice/#prep)

[Troubleshooting](https://tarahome.ai/setup/voice/#help)

M5Stack Atom EchoS3R / VoiceS3R · **C126-ECHO**

## Before you start

Allow 10–15 minutes. Keep the Echo unplugged until step 2.

-   A **new, factory-configured M5Stack Atom EchoS3R / VoiceS3R (C126-ECHO)** and a USB-C cable that carries data, not just power.
-   Your Tara server with **Tara Voice Setup** installed and your home’s 2.4 GHz Wi-Fi saved.
-   Your phone signed in to Home Assistant as the **home owner**.

**Stop here unless you have the new C126-ECHO.** For the original Atom Echo (C008-C), use [Home Assistant’s computer-based guide](https://www.home-assistant.io/voice_control/thirteen-usd-voice-remote/). For other models or a previously set up Echo, [check with Tara Home](mailto:hello@tarahome.ai) before proceeding.

Step 1 of 5

## Open Tara Voice Setup

In the **Home Assistant** app, go to **Settings → Apps → Tara Voice Setup**. Tap **Open Web UI**. If the app is stopped, tap **Start** first.

Look for **Connect a new Echo**. Keep the installer open on your phone. This guide never connects to your server or asks for a password.

Step 2 of 5

## Connect the Echo to your server

Connect only one new, factory-configured **C126-ECHO** at a time. Plug the USB-C end into the Echo and the other end directly into a spare USB port on the computer that runs Tara. Leave your other devices connected.

Use the oval USB-C socket, not the white connector.

Wait until your phone says **Echo detected** before pressing reset.

Step 3 of 5

## Hold the small side button

Leave the cable connected. Hold the **small reset button on the side** for about two seconds. Release it when the green light comes on. The light should go out. This puts the Echo in download mode.

Press this side button, not the large button on top.

Wait for **Install on this Echo?** on your phone. Keep the Echo in the same USB port.

Step 4 of 5

## Confirm and install Tara Voice

Only confirm if you just connected this new Echo. Note the device ending so you can identify it later. If you are unsure, stop. The prompt expires after five minutes.

In the installer on your phone, check the box and tap **Install Tara Voice** once.

**Leave the cable connected until you see “Ready to test.”** The backup takes several minutes. Do not press any buttons, restart the server or start a separate ESPHome pairing.

Example only. Your device ending will be different.

The server checks the board and saves a factory backup before replacing the firmware. It then sends the saved Wi-Fi settings over USB, pairs the Echo with Home Assistant and enables voice control. This does not turn on ambient recording.

Step 5 of 5

## Listen for two replies

Once you see **Ready to test**, ask these questions. Wait for the entire first reply before speaking again.

> “Okay Nabu, what time is it?”
> “Okay Nabu, what day is it?”

Move the Echo to a USB power adapter in its room. After it reconnects, open **Settings → Devices & services → ESPHome**. Select the new **tara-voice-…** device matching the ending you saw. Tap the pencil, assign its area and save.

Ask for the time once more in its new location. To add another new Echo, make sure the first is unplugged from the server and [check the next device](https://tarahome.ai/setup/voice/#prep).

## Troubleshooting

**I can’t find Tara Voice Setup.**

Check Settings → Apps, not the sidebar or the public app store. Make sure you are in the correct home with the owner account. If the app is missing, ask Tara Home to check your server.

**It still says “Connect a new Echo.”**

Only before starting an install, unplug the new Echo for ten seconds. Try a known USB data cable and a different port on the server. A wall charger will not work for setup. Wait for “Echo detected” before pressing reset.

**The green light doesn’t appear.**

Check the [side button photo](https://tarahome.ai/setup/voice/#reset). Hold the small side button, not the top. If the server never recognized the Echo, check the model and cable first.

**Setup expired or no firmware was written.**

Only if the prompt expired before installation or the installer confirms no firmware was written, unplug the Echo for ten seconds, reconnect and wait for detection. If the checks fail again, stop. Previously flashed devices and other factory software versions may not be supported.

**The screen closed, or setup needs attention.**

Leave the cable connected. Reopen Tara Voice Setup from Settings → Apps to check the current step. If it says “Setup needs attention,” do not flash again. Contact support with the step name only.

**I see “Ready to test” but hear nothing.**

Check that the new ESPHome device is online, its microphone is not muted and the volume is audible. Its assistant should be **Tara Local Voice**, the wake word **Okay Nabu** and the wake word engine **On device**. Give the first reply extra time. Do not reflash to troubleshoot audio.

Still stuck? [Email Tara Home](mailto:hello@tarahome.ai?subject=Tara%20Home%3A%20Voice%20setup) with the step name only. Leave out passwords, device IDs and personal details.

Product photos and reset instructions: [M5Stack](https://docs.m5stack.com/en/core/Atom_VoiceS3R).

[All setup guides](https://tarahome.ai/setup/)

[Next: Group two reading lamps](https://tarahome.ai/setup/lights/)

[Original page](https://tarahome.ai/setup/voice/)
