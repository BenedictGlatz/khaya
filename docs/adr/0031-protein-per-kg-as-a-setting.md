# 0031. The protein per kg of body weight is a setting per phase

- **Status:** Accepted
- **Date:** 2026-12-20

## Context

ADR 0029 fixed the protein at 2.0 g per kg of body weight (2.2 in a cut), and ADR 0030 switched
to fixed amounts per kg of fat-free mass once the body fat is known. People differ in what they
aim at, and the evidence gives ranges, not points:

- Bulk and maintenance: 1.6–2.2 g/kg. Morton et al. 2018 find gains levelling off around
  1.6 g/kg, and Iraki et al. 2019 recommend 1.6–2.2 g/kg for a bulk.
- Cut: 2.3–3.1 g/kg of fat-free mass (Helms et al. 2014, ISSN). That is about 2.0–2.6 g/kg of
  body weight at 15 % body fat. The upper end rests on weaker evidence.

## Decision

- The profile settings hold `proteinPerKg`, g per kg of body weight per phase (#323). It ranges
  from 1.0 to 3.5 in steps of 0.1. The defaults are 1.8 in a bulk, 2.0 in maintenance and 2.2 in
  a cut. Settings → Profile & goals shows each with its recommended range
  (`RECOMMENDED_PROTEIN_PER_KG`).
- With a recent body fat, the setting counts for a body of 15 % body fat
  (`REFERENCE_BODY_FAT_PERCENT`): protein = setting × fat-free mass / 0.85. A leaner body gets a
  little more, a fatter one a little less, and at 15 % it is the same as per kg of body weight.
  This replaces ADR 0030's fixed 2.4 / 2.7 g per kg of fat-free mass.
- Fat (1 g/kg) and carbs (ADR 0029) are unchanged.

## Consequences

- One number per phase, in the unit people know, whether or not the body fat is known.
- The server works out the targets from the same synced setting, so Claude follows it.

## Alternatives considered

- Always per kg of body weight: the body fat would no longer change the protein, though a heavy,
  fat body needs less per kg than a lean one.
- Two settings per phase, per kg of body weight and per kg of fat-free mass: twice the fields for
  a difference few would tune.
