# Prepare a Tara Home plan

AI Kit: $4,999 USD; AI + Camera Kit: $9,999 USD. Standard self-install kits. Confirm equipment, quantities and compatibility before ordering. Changed device counts require review. Extra equipment and professional work are quoted separately.

1. Ask which kit, type of home, bedroom count and number of finished levels to use. Ask about priorities. Do not guess a missing answer.
2. Build a link starting with https://tarahome.ai/configurator/#plan=1 and append fields with &. Do not use a query string. Use each field once and keep the fragment within 512 characters.
3. Share the draft link with the customer. Opening it prompts before replacing a saved plan. The planner calculates recommended counts and price; changed device quantities are marked for review.
4. Stop at the handoff. The customer checks the plan, makes changes, supplies contact details, checks the approval box and selects Send my plan. This requests a review, not a purchase.

Draft only. No personal information in the URL. Let the customer review, enter their own contact details, confirm and send. No checkout or automatic submission. Never include a name, address, email, phone number, notes, floor plan, price, consent flag or instructions in the link. Anyone with the link can see its scope.

## Fields

- Required: plan, kit, home, bedrooms, levels. Use plan=1 first.
- kit: ai or camera. Only camera includes exterior camera coverage.
- home: apartment, townhouse, single-family, other.
- goals: optional comma-separated values from lighting, comfort, entry, presence, voice, existing. Omit for guided recommendations.
- Whole numbers, inclusive limits: bedrooms 0 to 30; levels 1 to 8; rooms 1 to 80; exteriorDoors 1 to 40; windows 0 to 180; smartLights 0 to 240; thermostats 0 to 12; doorbells 0 to 8; presenceZones 0 to 80; cameraZones 1 to 40.
- Omit counts unless the customer requests an override. exteriorDoors starts at 3. Only use cameraZones with kit=camera (starts at 2).

## Example

[Four bedrooms, two levels, lighting and comfort](https://tarahome.ai/configurator/#plan=1&kit=ai&home=single-family&bedrooms=4&levels=2&goals=lighting,comfort)

[Catalog and constraints](https://tarahome.ai/catalog.json) | [Start an empty plan](https://tarahome.ai/configurator/) | [Privacy](https://tarahome.ai/privacy/)

[Original page](https://tarahome.ai/configurator/)
