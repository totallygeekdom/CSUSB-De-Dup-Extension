# Dedup scoring

How the Dedup analysis rates a pair of contacts (High, Medium or Low) and the number it records in the database's **Dedup Score** column.
**This file is generated** from the score engine in `Element451-UI-Perfection-v2.user.js` by `node scripts/scoring-chart.js`, and `npm test` fails when it
is out of date, so the numbers below are what runs. To change a number, edit `SCORE_W` / `SCORE_CUT` (or the rating line in `scorePair`) in the userscript, run
`npm run scoring`, and commit both. The reasoning behind the design is in section 10.6 of [`Full-Documentation-v2.md`](Full-Documentation-v2.md).

## Points per field

A field only counts when **both** records have it; a missing field scores 0 and is never held against a pair.

**Strong match** marks the matches that point to one person rather than a household: an ID, the birth date, the exact email, the phone and the address. They are tagged in the
Points view too. They are shown for information only: the rating is the points alone.

| Field | Match | Mismatch | Strong match |
|---|---|---|---|
| Coyote ID (School Id, or the number of a coyote.csusb.edu email) | +120 | -120 (hard conflict; not when one ID comes from an email) | **Yes** |
| CAS ID | +120 | -18, not a hard conflict (a student can have several applications) | **Yes** |
| Date of birth (only when both records hold a valid date: a real calendar day, 1920 or later, at least 10 years ago) | +40 | -45, not a hard conflict (one typo or a day/month swap: -20) | **Yes** |
| Email | +40 exact; +15 same name part (another domain, or only the numbers differ: maria.soto444 / maria.soto1111), and +10 more when the whole name before the @ is the same on a different domain (ana.cruz@gmail.com / ana.cruz@yahoo.com) | 0 (people have several) | **Yes** (exact only) |
| Phone | +25 | 0 | **Yes** |
| First name | +15 same; +7 nickname, initial or prefix | -30 |  |
| Last name | +15 same; +7 overlapping | -15 |  |
| Address (the page's own comparer) | +25 | -3 (people move) | **Yes** |
| Same address with the exact same first and last names (not a nickname, an initial or one name inside the other) | +10 extra | | |
| Same phone number with the exact same first and last names | +10 extra | | |
| Student type, academic level | +5 each | 0 |  |
| Schools (the Schools row; a school the records share, or two different California high schools from the CDE directory, matched by the school's code, else its name) | +5 a school in common | -10 two different high schools; a college, or a school not on the list, never counts against the pair | |
| Name of the other record found in an email address (counted whether or not the names match) | +6 first + last name, +4 first 3+ letters + last name (mar.soto), +3 first initial + last name, +2 first or last name alone (capped at +10 for the pair) | none |  |
| Birth date found in an email address | +20 full date that matches, +3 birth year | -8 (a full date that disagrees) |  |
| Bolt's own score | High +10, Medium +5 | Low -10; Bolt's analysis failed (it shows Error) -5; Bolt says "different people" -10, and then its High / Medium bonus is not given |  |
| Applicant with no Coyote ID vs a contact that has one | none | -40 | |

**Twin rule.** When the first names do not match (a nickname, an initial or one name inside the other still matches; a rhyme such as Kayla / Layla
does not) and no Coyote ID or CAS ID matches, what a family shares stops counting for the pair: the same or overlapping last name 0, the same
address -30, the same birth date -30 (instead of their usual points). The pair then shows a **Twins?** chip beside the score.

## Rating

- **High**: 70+ points and no hard conflict. The rating is the points alone.
- **Medium**: 45+ points.
- **Low**: everything else. A Low pair under 15 points is described as "probably different people" in the write-up.
- **Hard conflict**: two different Coyote IDs. It caps the pair at Low. Different CAS IDs are a small penalty, not a hard conflict: a student can have several applications. A different birth date is a heavy penalty, not a hard conflict.

## Sample pairs: High and Medium

Each row is run through the live engine (the Bolt score is not included unless the pair says so). Sorted by rating, then points.

| Pair | Points | Rating |
|---|---|---|
| Same Coyote ID + same name | 150 | **High** |
| Same CAS ID + same name | 150 | **High** |
| Same name + DOB + email + address, different phones | 145 | **High** |
| Same DOB + name + address, Bolt High | 115 | **High** |
| Same name + email + address, Bolt High | 115 | **High** |
| Same DOB + email + name | 110 | **High** |
| Same name + phone + address, Bolt High | 110 | **High** |
| Jr./Sr. (same name, address, family email, no DOB on file) | 109 | **High** |
| Same Coyote ID, different first name | 105 | **High** |
| Same Coyote ID + name, clearly different DOB | 105 | **High** |
| Same DOB + name + address | 105 | **High** |
| Same DOB + phone + name | 105 | **High** |
| Same name, email, phone and address, clearly different DOB | 95 | **High** |
| Same name, address and soft fields, Bolt High (nothing else strong) | 90 | **High** |
| Same DOB + address, same last name only | 80 | **High** |
| Same name + email + address + soft fields, clearly different DOB | 75 | **High** |
| Same name, a family name put first on one record (Lan Vo / Tran Mai Lan Vo), same DOB | 70 | **High** |
| Same DOB + name only | 70 | **High** |
| Same name + DOB + email, applicant vs a contact with a Coyote ID | 70 | **High** |
| Same DOB + address, no names on either record | 65 | Medium |
| Same name + address + DOB, applicant vs a contact with a Coyote ID | 65 | Medium |
| Jr./Sr. with clearly different DOBs | 64 | Medium |
| Bolt flags "different people", same name + birth date | 60 | Medium |
| Bolt rates Medium but flags "different people", same name + birth date | 60 | Medium |
| Different CAS IDs, same name and birth date | 52 | Medium |
| Same first name, overlapping last names, emails differing only in the numbers (maria.soto444 / maria.soto1111) | 47 | Medium |

## Examples of Low scores

A pair is Low under 45 points, or when two IDs disagree. In practice that is a pair with little in common, or with evidence pointing the other way: different names, a different
birth date, a different ID. A single shared fact (the same email, phone, address or birth date) is not enough on its own, because families and roommates share them. The last column shows how the
points add up. Closest to Medium first.

| Pair | Points | How it adds up |
|---|---|---|
| Same name only, Bolt High | 40 | First name +15, Last name +15, Bolt +10 |
| Same name, nothing else known | 30 | First name +15, Last name +15 |
| Same name, different address | 27 | First name +15, Last name +15, Address -3 |
| Different Coyote IDs, everything else the same | 25 | Coyote ID -120, Date of birth +40, Email +40, First name +15, Last name +15, Address +25, Same name at the same address +10 (hard conflict: capped at Low) |
| Same name + address, applicant vs a contact with a Coyote ID | 25 | Applicant vs Coyote ID -40, First name +15, Last name +15, Address +25, Same name at the same address +10 |
| Same name, different birth date, same address | 20 | Date of birth -45, First name +15, Last name +15, Address +25, Same name at the same address +10 |
| Same name, Bolt says Low | 20 | First name +15, Last name +15, Bolt -10 |
| Siblings: same last name and family email, no shared address | 14 | Email +40, First name -30, Name in email +4 |
| Same name, birth date one typo apart | 10 | Date of birth -20, First name +15, Last name +15 |
| Same first name only, different last name | 0 | First name +15, Last name -15 |
| Same email only (a shared family email), different names | -3 | Email +40, First name -30, Last name -15, Name in email +2 |
| Same name, clearly different birth date | -15 | Date of birth -45, First name +15, Last name +15 |
| Siblings (same last name, address, family email; different first name) | -16 | Email +40, First name -30, Address -30, Name in email +4 |
| Same phone only (a family line), different names | -20 | Phone +25, First name -30, Last name -15 |
| Same last name only, different first name | -30 | First name -30 |
| Parent/child (same phone and address, different names) | -35 | Phone +25, First name -30, Address -30 |
| Same email, different names and different birth dates | -48 | Date of birth -45, Email +40, First name -30, Last name -15, Name in email +2 |
| Relatives: same last name and address, different first names | -60 | First name -30, Address -30 |
| Same address only (roommates), different names | -75 | First name -30, Last name -15, Address -30 |
| Same birth date only (a coincidence), different names | -75 | Date of birth -30, First name -30, Last name -15 |
| Twins (same last name, DOB, address; different first name) | -90 | Date of birth -30, First name -30, Address -30 |
| Completely different people | -93 | Date of birth -45, First name -30, Last name -15, Address -3 |

## Known trade-offs

- **Households.** Twins and siblings with different first names are Low under the twin rule. A real duplicate whose first name has a typo
  (Maria / Marai) is caught by it too and lands on Low, so it waits for you instead of being merged.
- **Points only.** High is 70+ points, whatever they come from, so a pair can reach it with no birth date, ID, email or phone: the same name with Bolt High,
  name-based emails and soft fields add up to 80. A Jr./Sr. with the same name, address and a family email or phone (no birth date on file) is High too.
- **Birth date and address alone.** With no names on either record the pair stays Medium (65); a last name is enough to reach High.
- **Bolt's "different people" flag.** It costs -10, which a same name and birth date outweigh: that pair is Medium (see the sample rows), not Low.
- **An ID match outweighs a disagreeing birth date.** A matching Coyote ID or CAS ID with the same name is High even when the birth dates are clearly different.
