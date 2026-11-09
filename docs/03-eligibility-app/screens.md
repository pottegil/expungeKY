# Kentucky Expungement Eligibility App — every screen, verbatim

Entry URL: https://john-potter.app.law/kentucky-expungement-eligibility-app?access_key=YR47Pd2cd0U7lVjAc78yhhoh0

> VERBATIM NOTICE: All screen text, field labels, choice labels and notes below are copied byte-for-byte from the live Afterpattern
> app definition (captured 2026-11-09 via the app's own JSON API). Text is shown inside ```markdown fences exactly as authored
> (Afterpattern renders it as Markdown; `\r\n` line endings normalized to `\n`). Typos, spacing, capitalization and odd
> characters are intentional reproductions of the source. **Do not edit this text.** The machine-readable source is
> [raw/blocks.json](raw/blocks.json).

How to read a screen:

- **Body** is the main screen text (Afterpattern `subquestion`).
- **Fields** are listed in display order. `note` fields are read-only text that appears on the screen; if a field has a
  **Show if** condition, it is only displayed (live, on the same screen) when the condition is true — this is how the app
  shows *"You are not eligible…"* / *"You are eligible…"* messages as soon as the user picks an answer.
- **Next screen** lists every transition observed when each possible answer was submitted.

## S01 — CAN YOUR CHARGE OR CONVICTION BE EXPUNGED i.e. ERASED ? Answ…

- Afterpattern block id: `894079` · type: `info` · Back button: no

**Body:**

```markdown
## **CAN YOUR CHARGE OR CONVICTION BE EXPUNGED (i.e. ERASED)?**
##
## Answer  a few yes/no questions and you'll know whether a partiular conviction or charge may expunged. The "correct" answer is not always a "yes" or a "no."
## You don't have to know all the particulars of your case (for example, the case number); just do the best you can. If it appears you have an potentially expungable conviction or charge you can obtain those details later.
## What types of cases can be expunged--- virtually all dismissed charges can be expunged, charges for which you have received a full pardon, most class D felonies (crimes with a penalty range of 1-5 years),   misdemeanors (maximum punishment 12 months) and lesser offenses.
## With these types of cases, the issue is more likely to be the timing, i.e. when did you finish your sentence, have you had additional convictions, etc.
## A particular case will often contain more than one charge. Answer these questions with information for the MOST SERIOUS CHARGE. In most cases lesser charges can also be expunged when the most serious charge is expunged.
## **Let's get started.**
```

**Field 1** — type `acknowledgement` · variable `___ivn_68` (Intro is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S02 |

---

## S02 — What kind of record do you want to expunge?

- Afterpattern block id: `894083` · type: `question` · Back button: yes
- Reached from: S01

**Body:**

```markdown
##
```

**Field 1** — type `radio` · variable `___ivn_122` (F_M_NC)

```markdown
What kind of record do you want to expunge?
```

| stored value | choice label (verbatim) |
|---|---|
| `F_Guilty` | I want to expunge a **FELONY conviction**. |
| `M_Guilty` | I want to expunge **a** **MISDEMEANOR, a VIOLATION OR a TRAFFIC INFRACTION conviction.** |
| `NC` | I want to expunge a case that ended **WITHOUT any conviction**. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [What kind of record do you want to expunge?] = "F_Guilty" | S03 |
| [What kind of record do you want to expunge?] = "M_Guilty" | S04 |
| [What kind of record do you want to expunge?] = "NC" | S05 |

---

## S03 — Have you received a full Pardon from the governor?

- Afterpattern block id: `894088` · type: `question` · Back button: yes
- Reached from: S02

**Field 1** — type `yesnoradio` · variable `___ivn_110` (F_PARDON is true)

```markdown
Have you received a full Pardon from the governor?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have you received a full Pardon from the governor?] = Yes | S06 |
| [Have you received a full Pardon from the governor?] = No | S07 |

---

## S04 — There is a process for certain drug charges, called void and…

- Afterpattern block id: `894095` · type: `question` · Back button: yes
- Reached from: S02

**Body:**

```markdown
There is a process for certain drug charges, called void and seal. It is like expungement except it is not as thorough.
```

**Field 1** — type `yesnoradio` · variable `___ivn_147` (M_VOID is true)

```markdown
Has your conviction been voided and Sealed?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Has your conviction been voided and Sealed?] = Yes | S08 |
| [Has your conviction been voided and Sealed?] = No | S09 |

---

## S05 — After a specified length of time virtually all charges that …

- Afterpattern block id: `894106` · type: `question` · Back button: yes
- Reached from: S02

**Body:**

```markdown
After a specified length of time virtually all charges that ended without a conviction may be expunged. The waiting periods vary depending upon the way in which the charge ended.


Also petitions seeking to expunge a charge where there was no conviction can be filed without a report from the Kentucky State Police, without a filing fee, and with no additional fee due when the charge is expunged. In short, unlike cases ending with a conviction, there are no fees.
```

**Field 1** — type `radio` · variable `___ivn_149` (NC_Type) · **required**

```markdown
How did your charge finally end (select one)?
```

| stored value | choice label (verbatim) |
|---|---|
| `NC_A` | There was an aquittal. That is, after a trial before a jury or judge you were found not quilty. |
| `NC_DWP` | The charge was dismissed with prejudice, meaning the prosecution cannot refile the case. |
| `NC_DWOP` | The charge was dismissed without prejudice, meaning the prosecution could reactivate the case in the future. |
| `NC_GJ` | The case was in district court, was sent to a grand jury to determine whether you should be indicted and nothing has happened. |
| `NC_Other` | The case was disposed of by some other means. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [How did your charge finally end select one ?] = "NC_A" | S10 |
| [How did your charge finally end select one ?] = "NC_DWP" | S11 |
| [How did your charge finally end select one ?] = "NC_DWOP" | S12 |
| [How did your charge finally end select one ?] = "NC_GJ" | S13 |
| [How did your charge finally end select one ?] = "NC_Other" | S14 |

---

## S06 — Only three more questions.

- Afterpattern block id: `894085` · type: `question` · Back button: yes
- Reached from: S03, S07

**Body:**

```markdown
Only three more questions.
```

**Field 1** — type `yesnoradio` · variable `___ivn_88` (F_FIN_SENT_5Yrs is true)

```markdown
Did you finish your sentence or probation more than 5 years ago?
```

**Field 2** — type `note` · variable `___ivn_89`
- **Show if:** (NOT `___ivn_88` (F_FIN_SENT_5Yrs is true)) is truthy

```markdown
Your are **not** eligibe for an expungement. **You must wait until the 5 years have passed**.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did you finish your sentence or probation more than 5 years …] = Yes | S15 |
| [Did you finish your sentence or probation more than 5 years …] = No | S16 |

---

## S07 — You may expunge any class D felony including a crime committ…

- Afterpattern block id: `894090` · type: `question` · Back button: yes
- Reached from: S03

**Body:**

```markdown
You may expunge  any class D felony  (including a crime committed before Jan 1, 1975 that carried a maximum sentence of 5 years) EXCEPT the following:


1. Driving under the influence, 4th Offense (KRS 189A.010)
2. Assault on family member (KRS 508.032 )
3. Impersonating a peace officer (KRS 519.055)
4. Abuse of public office
5. A sex offense
6. An offense committed against a child
7. An offense that resulted in serious bodily injury or death
```

**Field 1** — type `yesnoradio` · variable `___ivn_118` (F_EXCLUDED is true)

```markdown
Is your offense one of the seven excluded offenses listed above?
```

**Field 2** — type `note` · variable `___ivn_73d77bb072d24983ba19978e190506e4`
- **Show if:** `___ivn_118` (F_EXCLUDED is true) is truthy

```markdown
You are not entitiled to an expungement.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Is your offense one of the seven excluded offenses listed ab…] = Yes | S16 |
| [Is your offense one of the seven excluded offenses listed ab…] = No | S06 |

---

## S08 — To expunge a misdemeanor conviction you must have a pretty c…

- Afterpattern block id: `894097` · type: `question` · Back button: yes
- Reached from: S04, S09

**Body:**

```markdown
To expunge a  misdemeanor conviction you must have a pretty clean slate for the last 5 years

(NOTE: "pretty clean" means violations and traffic infractions do not count)?
```

**Field 1** — type `yesnoradio` · variable `___ivn_136` (M_FIVE_YR is true)

```markdown
Have you been convicted of a felony or misdemeanor in the past five years?
```

**Field 2** — type `note` · variable `___ivn_137`
- **Show if:** `___ivn_136` (M_FIVE_YR is true) is truthy

```markdown
You are **not** eligible to expunge a felony or a misdemeanor conviction at this time. However you may be eligible to expunge charges that did not end with a conviction, and of course, you may be eligible after you have gone 5 years without a felony or misdemeanor conviction.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have you been convicted of a felony or misdemeanor in the pa…] = Yes | S16 |
| [Have you been convicted of a felony or misdemeanor in the pa…] = No | S17 |

---

## S09 — Did you finish your sentence or probation more than 5 years …

- Afterpattern block id: `894096` · type: `question` · Back button: yes
- Reached from: S04

**Field 1** — type `yesnoradio` · variable `___ivn_145` (M_FIN_SENT_5Yrs is true)

```markdown
Did you finish your sentence or probation more than 5 years ago
```

**Field 2** — type `note` · variable `___ivn_146`
- **Show if:** (NOT `___ivn_145` (M_FIN_SENT_5Yrs is true)) is truthy

```markdown
Your charge is **not** eligibe for expungement. You must wait until the 5 years have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did you finish your sentence or probation more than 5 years …] = Yes | S08 |
| [Did you finish your sentence or probation more than 5 years …] = No | S16 |

---

## S10 — An amendment to the expungement statute which took effect Ju…

- Afterpattern block id: `894107` · type: `question` · Back button: yes
- Reached from: S05

**Body:**

```markdown
An amendment to the expungement statute which took effect July 15, 2020 requires courts to automatically expunge certain acquittals after that date.
```

**Field 1** — type `yesnoradio` · variable `___ivn_181` (NC_A__After_7_14 is true) · **required**

```markdown
Was your acquittal entered after July 14, 2020
```

**Field 2** — type `note` · variable `___ivn_182`
- **Show if:** `___ivn_181` (NC_A__After_7_14 is true) is truthy

```markdown
If your acquittal was entered after July 14, 2020 and the charge was either a felony or a misdemeanor (and not, for example, a lesser traffic offense), the court should, on its own and without any petition by you, order the case expunged 30 days after the order was entered. If you case meets these criteria you may wish to check to see if your case has been,or is scheduled to be,  expunged by the court before proceeding with a petition on your own. See AOC explination click [HERE](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx)  and choose "Auto Expungement."


**However**, you can finish the app very easily by answering  just a few more questions. You can still contact the court.
```

**Field 3** — type `checkboxes` · variable `___ivn_220` (NC_A_Stop_APP)
- **Show if:** `___ivn_181` (NC_A__After_7_14 is true) is truthy

```markdown
Do you want to stop this app and check on your acquittal?   Please remember you can finish this app and  also check to see if the court has, dismissed, or will dismiss, your case.
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I'll stop this app on this charge |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your acquittal entered after July 14, 2020] = Yes; [checkbox vn_220] = unchecked | S18 |
| [Was your acquittal entered after July 14, 2020] = Yes; [checkbox vn_220] = checked: Yes | S16 |
| [Was your acquittal entered after July 14, 2020] = No | S18 |

---

## S11 — An amendment to the expungement statute which took effect Ju…

- Afterpattern block id: `894110` · type: `question` · Back button: yes
- Reached from: S05

**Body:**

```markdown
An amendment to the expungement statute which took effect July 15, 2020 requires courts to automatically expunge certain cases that were dismissed with prejudice after that date.
```

**Field 1** — type `yesnoradio` · variable `___ivn_184` (NC_DWP__After_7_14_1 is true) · **required**

```markdown
Was your your case dismissed with prejudice after July 14, 2020
```

**Field 2** — type `note` · variable `___ivn_185`
- **Show if:** `___ivn_184` (NC_DWP__After_7_14_1 is true) is truthy

```markdown
If your Dismissal with Prejudice was entered after July 14, 2020 and 1) the charge was either a felony or a misdemeanor (and not, for example, a lesser traffic offense), 2) all other charges in the case were also dismissed with prejudice and 3) the dismissal was not in exchange for a quilty plea in another case, then the court should, on its own without any petition by you, order the case expunged 30 days after the order was entered. If your case meets these criteria you may wish to check to see if your case has been, or will be,  expunged by the court before proceeding with a petition on your own. See AOC: [Auto Expungements](https://kycourts.gov/expungement/Pages/default.aspx)


**However**, you can finish the app very easily by answering  just a few more questions. You can still contact the court.
```

**Field 3** — type `checkboxes` · variable `___ivn_222` (NC_DWP_After_Stop)
- **Show if:** `___ivn_184` (NC_DWP__After_7_14_1 is true) is truthy

```markdown
Do you want to stop this app and check on your acquittal?   But remember you can finish this app and  also check to see if the court has dismissed, or will dismiss, your case.
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes_Stop_App` | Yes, I would like to stop and check this charge. |

- Default: `{"Yes_Stop_App": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your your case dismissed with prejudice after July 14, 2…] = Yes; [checkbox vn_222] = unchecked | S19 |
| [Was your your case dismissed with prejudice after July 14, 2…] = Yes; [checkbox vn_222] = checked: Yes_Stop_App | S16 |
| [Was your your case dismissed with prejudice after July 14, 2…] = No | S19 |

---

## S12 — You have answered that your case was dismissed without preju…

- Afterpattern block id: `894114` · type: `question` · Back button: yes
- Reached from: S05

**Body:**

```markdown
You have answered that your case  was dismissed without prejudice.
```

**Field 1** — type `yesnoradio` · variable `___ivn_61` (NC_DWOP_FURTHER is true) · **required**

```markdown
Are there any further proceedings pending?
```

**Field 2** — type `note` · variable `___ivn_62`
- **Show if:** `___ivn_61` (NC_DWOP_FURTHER is true) is truthy

```markdown
You are not entitled to an expungement you must wait until your case is over.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are there any further proceedings pending?] = Yes | S16 |
| [Are there any further proceedings pending?] = No | S20 |

---

## S13 — You have answered that your case was referred to the Grand J…

- Afterpattern block id: `894119` · type: `question` · Back button: yes
- Reached from: S05

**Body:**

```markdown
You have answered that your case was referred to the Grand Jury.
```

**Field 1** — type `yesnoradio` · variable `___ivn_51` (NC_GJ_FURTHER is true) · **required**

```markdown
Are there any further proceedings pending?
```

**Field 2** — type `note` · variable `___ivn_52`
- **Show if:** `___ivn_51` (NC_GJ_FURTHER is true) is truthy

```markdown
You are not entitled to an expungement you must wait until your case is over.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are there any further proceedings pending?] = Yes | S16 |
| [Are there any further proceedings pending?] = No | S21 |

---

## S14 — If your case is over, but it didn't end with one of the outc…

- Afterpattern block id: `894121` · type: `info` · Back button: yes
- Reached from: S05

**Body:**

```markdown
If your case is over, but it didn't end with one of the outcomes described above, you can still get it expunged. For example, if it ended through a successful diversion progam, you are entitled to an expungement.


However, some judges and prosecutors may not treat a successuful diversion program as a dismissal without further action on your part. Also this may depend on the specific wording of the diversion order. You may legitimately file a dismissal petition so long as you clearly indicate that the case was diverted and you successfully completed the diversion. If the judge requires additional action you will just have to meet  those requirements.


THERE ARE UNLIKELY TO BE  FEES FOR FILING OR OBTAINING THE EXPUNEMENT OF A CHARGE THAT  ENDED WITHOUT A CONVICTION.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO ExpungeKY.com.
```

**Field 1** — type `acknowledgement` · variable `___ivn_70` (NC_OTHER is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S15 — To expunge a conviction you must have a pretty clean slate f…

- Afterpattern block id: `894086` · type: `question` · Back button: yes
- Reached from: S06

**Body:**

```markdown
To expunge a  conviction you must have a pretty clean slate for the last 5 years

(NOTE: "pretty clean" means violations and traffic infractions do not count)?


Only two more questions.
```

**Field 1** — type `yesnoradio` · variable `___ivn_72` (F_CLEAN_FIVE_YR is true)

```markdown
Have you been convicted of a felony or misdemeanor in the past five years?
```

**Field 2** — type `note` · variable `___ivn_73`
- **Show if:** `___ivn_72` (F_CLEAN_FIVE_YR is true) is truthy

```markdown
You are **not** eligible to expunge a felony or a misdemeanor conviction. However you may be eligible to expunge charges that did not end with a conviction, and of course, you may be eligible after you have gone 5 years without a felony or misdemeanor conviction.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have you been convicted of a felony or misdemeanor in the pa…] = Yes | S16 |
| [Have you been convicted of a felony or misdemeanor in the pa…] = No | S22 |

---

## S16 — Do you want to check another charge or conviction? If so cli…

- Afterpattern block id: `loop-review` · type: `loop_review` · Back button: no
- Reached from: S06, S07, S08, S09, S10, S11, S12, S13, S14, S15, S17, S18, S19, S20, S21, S22, S25, S26, S28, S30, S31, S32, S33, S34, S36, S37, S38, S39

**Body:**

```markdown
Do you want to check another charge or conviction?


If so click "Add." Otherwise, hit "Continue."


Remember, even though you might not be eligible to expunge one charge, you may be able to expunge a different one.
```

*Loop review screen (Afterpattern built-in): shows the list of items entered so far (numbered) with **Edit** / **Delete** for each, an **Add** button (starts the loop again for another item) and **Continue** (ends the loop).*

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue (end loop) | S23 |

---

## S17 — If you would like to check to see if you have any pending ca…

- Afterpattern block id: `894098` · type: `question` · Back button: yes
- Reached from: S08

**Body:**

```markdown
If you would like to check to see if you have any pending case click [HERE](https://kcoj.kycourts.net/kyecourts/Login/UserRegistration) and register as a guest (last choice at bottom of list) or click [HERE](https://kcoj.kycourts.net/kyecourts/login/guestlogin).
```

**Field 1** — type `radio` · variable `___ivn_158` (M_PENDING) · **required**

```markdown
Do you have any pending misdemeanor or felony charges?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I have a pending misdemeanor or felony charge. |
| `No` | No, I have no pending misdemeanor or felony charges. |

**Field 2** — type `note` · variable `___ivn_161`
- **Show if:** (`___ivn_158` (M_PENDING) == "Yes") is truthy

```markdown
You are **not** eligible for an expungement. You must wait until your charges are resolved.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you have any pending misdemeanor or felony charges?] = "Yes" | S16 |
| [Do you have any pending misdemeanor or felony charges?] = "No" | S24 |

---

## S18 — You have answered that you were aquitted.

- Afterpattern block id: `894108` · type: `question` · Back button: yes
- Reached from: S10

**Body:**

```markdown
You have answered that you were aquitted.
```

**Field 1** — type `yesnoradio` · variable `___ivn_20` (NC_A_OVER is true) · **required**

```markdown
Are there any further proceedings pending?
```

**Field 2** — type `note` · variable `___ivn_32`
- **Show if:** `___ivn_20` (NC_A_OVER is true) is truthy

```markdown
You are not entitled to an expungement at this time.  You must wait until your case is completely finished.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are there any further proceedings pending?] = Yes | S16 |
| [Are there any further proceedings pending?] = No | S25 |

---

## S19 — You have answered that your charge was dismissed with prejud…

- Afterpattern block id: `894111` · type: `question` · Back button: yes
- Reached from: S11

**Body:**

```markdown
You have answered that your charge was dismissed with prejudice.
```

**Field 1** — type `yesnoradio` · variable `___ivn_39` (NC_DWP_FURTHER is true) · **required**

```markdown
Are there any further proceedings pending?
```

**Field 2** — type `note` · variable `___ivn_40`
- **Show if:** `___ivn_39` (NC_DWP_FURTHER is true) is truthy

```markdown
You are not entitled to an expungement. You must wait until your case is over.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are there any further proceedings pending?] = Yes | S16 |
| [Are there any further proceedings pending?] = No | S26 |

---

## S20 — You have answered that your charge was dismissed without pre…

- Afterpattern block id: `894115` · type: `question` · Back button: yes
- Reached from: S12

**Body:**

```markdown
You have answered that your charge was dismissed without prejudice.and that there are no further proceedings.
```

**Field 1** — type `yesnoradio` · variable `___ivn_54` (NC_DWOP_Deal is true) · **required**

```markdown
Was that dismissal of ths charge in exhange for you pleading guilty to some other charge?
```

**Field 2** — type `note` · variable `___ivn_55`
- **Show if:** `___ivn_54` (NC_DWOP_Deal is true) is truthy

```markdown
You are not entitiled to any expungement of this charge. The dismissal was part of a plea deal and hence not a true dismissal. However the charge can  most likely be expunged if, and when, the conviction resulting from the plea is expunged.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was that dismissal of ths charge in exhange for you pleading…] = Yes | S16 |
| [Was that dismissal of ths charge in exhange for you pleading…] = No | S27 |

---

## S21 — You have said that your case was referred to the Grand Jury …

- Afterpattern block id: `894120` · type: `question` · Back button: yes
- Reached from: S13

**Body:**

```markdown
You have said that your case was  referred to the Grand Jury and that there are no futher proceedings pending.
```

**Field 1** — type `yesnoradio` · variable `___ivn_64` (NC_GJ_6MO is true) · **required**

```markdown
Has it been more than 6 months since your case was referred to the Grand Jury?
```

**Field 2** — type `note` · variable `___ivn_65`
- **Show if:** `___ivn_64` (NC_GJ_6MO is true) is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGEMENT.


THERE ARE NO FEES TO FILE FOR, OR OBTAIN, THE EXPUNEMENT OF A CHARGE THAT WAS REFERRED TO A GRAND JURY THAT DID NOT INDICT.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO [ExpungeKY.com](https://expungeky.com/).
```

**Field 3** — type `note` · variable `___ivn_66`
- **Show if:** (NOT `___ivn_64` (NC_GJ_6MO is true)) is truthy

```markdown
You are not entitled to an expungement. You must wait until the 6 months have passed
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Has it been more than 6 months since your case was referred …] = Yes | S16 |
| [Has it been more than 6 months since your case was referred …] = No | S16 |

---

## S22 — Only one more question. If you would like to check to see if…

- Afterpattern block id: `894087` · type: `question` · Back button: yes
- Reached from: S15

**Body:**

```markdown
Only one more question.


If you would like to check to see if you have any pending case click [HERE](https://kcoj.kycourts.net/kyecourts/Login/UserRegistration) and register as a guest (last choice at bottom of list) or click [HERE.](https://kcoj.kycourts.net/kyecourts/login/guestlogin)
```

**Field 1** — type `radio` · variable `___ivn_155` (F_PENDING) · **required**

```markdown
Do you have any pending misdemeanor or felony charges?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I have a pending misdemeanor or felony charge |
| `No` | No, I have no pending misdemeanor or felony charges |

**Field 2** — type `note` · variable `___ivn_162`
- **Show if:** (`___ivn_155` (F_PENDING) == "Yes") is truthy

```markdown
You are  **not** eligible for an expungement. You must wait until your charges are resolved.
```

**Field 3** — type `note` · variable `___ivn_482a40c585bd422ca4ab9f9c067fb760`
- **Show if:** (`___ivn_155` (F_PENDING) == "No") is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGMENT.


TO OBTAIN AN EXPUNGEMENT YOU WILL HAVE TO HAVE A CERTIFICATE FROM THE KENTUCKY STATE POLICE. IT COSTS $40.  TO ORDER YOUR CERTIFICATE, CLICK [Here](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) AND THEN SELECT "Steps to Obtain an Expungement Certification."

THE CERTIFICATE COULD TAKE UP TO 90 DAYS TO ARRIVE.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO [ExpungeKY.com](https://expungeky.com/) AND SELECT "CREATE A PETITION."
```

**Field 4** — type `checkboxes` · variable `___ivn_ce1402f53a4446068c75d0c17833bffe` (F_Printout) · **required**
- **Show if:** (`___ivn_155` (F_PENDING) == "No") is truthy

| stored value | choice label (verbatim) |
|---|---|
| `f_Wants` | Would like a printout of your answers? |

- Default: `{"f_Wants": false}`

**Field 5** — type `text` · variable `___ivn_37ccfd9fb7e449c4a3d9f9590e5f7ca7` (F_Printou_Identifyier)
- **Show if:** (`___ivn_ce1402f53a4446068c75d0c17833bffe` (F_Printout) has checked box "f_Wants") is truthy

```markdown
Would you like to add a label, case name or other material to identify the printout?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you have any pending misdemeanor or felony charges?] = "Yes" | S16 |
| [Do you have any pending misdemeanor or felony charges?] = "No"; [checkbox 33bffe] = unchecked | S16 |
| [Do you have any pending misdemeanor or felony charges?] = "No"; [checkbox 33bffe] = checked: f_Wants; [Would you like to add a label, case name or other material t…] = (text) | S28 |

---

## S23 — We would appreciate your feedback. Particularly if you have …

- Afterpattern block id: `894081` · type: `question` · Back button: yes
- Reached from: S16

**Body:**

```markdown
We would appreciate your feedback. Particularly if you have found an error or have a suggestion (small or large) to improve this app.
```

**Field 1** — type `checkboxes` · variable `___ivn_127` (NC_FEEDBACK)

| stored value | choice label (verbatim) |
|---|---|
| `YES` | YES, I'll leave feedback. |

- Default: `{"YES": false}`

**Field 2** — type `area` · variable `___ivn_130` (USER_FEEDBACK)
- **Show if:** (`___ivn_127` (NC_FEEDBACK) has checked box "YES") is truthy

```markdown
Type your feedback here.
```

**Field 3** — type `text` · variable `___ivn_131` (USER_EMAIL)
- **Show if:** (`___ivn_127` (NC_FEEDBACK) has checked box "YES") is truthy

```markdown
Your email. (Optional)
```

**Field 4** — type `note` · variable `___ivn_4aee1e93d70a434c9b091af7575ee1e1`
- **Show if:** (`___ivn_127` (NC_FEEDBACK) has checked box "YES") is truthy

```markdown
You must continue by hittng the "continue" button to send your email.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [checkbox vn_127] = unchecked | S29 |

---

## S24 — Convictions in certain cases can be used to increase the pun…

- Afterpattern block id: `894099` · type: `question` · Back button: yes
- Reached from: S17

**Body:**

```markdown
Convictions in certain cases can be used to increase the punishments for later repeat offenses. Examples of these charges are: Drunk Driving (KRS 189A.010 (5) - 10 years); ; Assault Fourth Degree Domestic Violence (KRS 508.032 - 5 years); Trafficking in Marijuana under Eight Ounces (KRS 218A.1421(2) - no limit). To view the Kentucky Revised Statures click [Here](https://legislature.ky.gov/Law/Statutes/Pages/default.aspx).
```

**Field 1** — type `yesnoradio` · variable `___ivn_101` (M_IS_ENHANC is true)

```markdown
Is your conviction one that could be used to increase the penalty for a later repeat offense?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Is your conviction one that could be used to increase the pe…] = Yes | S30 |
| [Is your conviction one that could be used to increase the pe…] = No | S31 |

---

## S25 — You have said that you were acquitted and that there are no …

- Afterpattern block id: `894109` · type: `question` · Back button: yes
- Reached from: S18

**Body:**

```markdown
You have said that you were acquitted and that there are no futher proceedings pending.
```

**Field 1** — type `yesnoradio` · variable `___ivn_22` (NC_A_60_Days is true)

```markdown
Did  your case end more than 60 days ago?
```

**Field 2** — type `note` · variable `___ivn_23`
- **Show if:** `___ivn_22` (NC_A_60_Days is true) is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGEMENT.


THERE ARE NO FEES TO FILE FOR, OR OBTAIN, THE EXPUNEMENT OF AN AQUITTAL.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO [ExpungeKY.com](https://expungeky.com/)[.](ExpungeKY.com)
```

**Field 3** — type `note` · variable `___ivn_35`
- **Show if:** (NOT `___ivn_22` (NC_A_60_Days is true)) is truthy

```markdown
You are  not entitled to an expungement at this time. You must wait until the 60 days have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did your case end more than 60 days ago?] = Yes | S16 |
| [Did your case end more than 60 days ago?] = No | S16 |

---

## S26 — You have answered that your charge was dismissed with prejud…

- Afterpattern block id: `894112` · type: `question` · Back button: yes
- Reached from: S19

**Body:**

```markdown
You have answered that your charge was dismissed with prejudice.and that there are no further proceedings.
```

**Field 1** — type `yesnoradio` · variable `___ivn_48` (NC_DWP_Deal is true) · **required**

```markdown
Was the dismissal of ths charge in exhange for you pleading guilty to some other charge?
```

**Field 2** — type `note` · variable `___ivn_49`
- **Show if:** `___ivn_48` (NC_DWP_Deal is true) is truthy

```markdown
You are not entitiled to any expungement of this charge. The dismissal was part of a plea deal and hence not a true dismissal. However this charge can  most likely be expunged when the conviction resulting from the plea is expunged.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was the dismissal of ths charge in exhange for you pleading …] = Yes | S16 |
| [Was the dismissal of ths charge in exhange for you pleading …] = No | S32 |

---

## S27 — You have said that your case was dismissed without prejudice…

- Afterpattern block id: `894116` · type: `question` · Back button: yes
- Reached from: S20

**Body:**

```markdown
You have said that your case was  dismissed without prejudice and that there are no futher proceedings pending.
```

**Field 1** — type `radio` · variable `___ivn_201` (NC_DWOP_F_M) · **required**

```markdown
Was your charge a Felony, a Misdemeanor or less serious charge?
```

| stored value | choice label (verbatim) |
|---|---|
| `NC_DWOP_F` | My Case was a felony |
| `NC_DWOP_M` | My Case was a misdemeanor or a lesser Charge. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your charge a Felony, a Misdemeanor or less serious char…] = "NC_DWOP_F" | S33 |
| [Was your charge a Felony, a Misdemeanor or less serious char…] = "NC_DWOP_M" | S34 |

---

## S28 — Click the icon below for your completed felony questionnaire…

- Afterpattern block id: `894092` · type: `info` · Back button: yes
- Reached from: S22

**Body:**

```markdown
Click the icon below for your completed felony questionnaire/answers printout.  Be sure to download or print it before closing the browser window.  No copy is saved in the App. You may of course use this app again. Here is your printout.
```

**Field 1** — type `acknowledgement` · variable `___ivn_233` (F_Get_Printout_Pardon is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **List_of_Answers_Felony_Pardon(6-23)** (Afterpattern template id 28368, global id 12); download file name pattern: `TEST LABEL - Answers_Felony_Pardon` — only if `___ivn_110` (F_PARDON is true) is truthy
  - Sample output (filled with test answers): [block894092__List_of_Answers_Felony_Pardon(6-23).pdf](generated-samples/block894092__List_of_Answers_Felony_Pardon%286-23%29.pdf) · extracted text: [block894092__List_of_Answers_Felony_Pardon(6-23).pdf.txt](generated-samples/block894092__List_of_Answers_Felony_Pardon%286-23%29.pdf.txt)
- `pdf` template **List_of_Answers_Felony_No_Pardon(6-23)** (Afterpattern template id 28367, global id 11); download file name pattern: `TEST LABEL - Answers_Felony_No_Pardon` — only if (NOT `___ivn_118` (F_EXCLUDED is true)) is truthy
  - Sample output (filled with test answers): [block894092__List_of_Answers_Felony_No_Pardon(6-23).pdf](generated-samples/block894092__List_of_Answers_Felony_No_Pardon%286-23%29.pdf) · extracted text: [block894092__List_of_Answers_Felony_No_Pardon(6-23).pdf.txt](generated-samples/block894092__List_of_Answers_Felony_No_Pardon%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S29 — Hope you have found this program useful.

- Afterpattern block id: `894082` · type: `final` · Back button: yes
- Reached from: S23

**Body:**

```markdown
Hope you have found this program useful.
```

**Field 1** — type `note` · variable `___ivn_a69e4300f39f4f44baf25f339b847f2e`
- **Show if:** (`___ivn_127` (NC_FEEDBACK) has checked box "YES") is truthy

```markdown
And thanks for your feedback. It is appreciated
```

**Field 2** — type `note` · variable `___ivn_af99710c388143dcbf65616777f5901c`

```markdown
To exit this program close this window.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S35 |

---

## S30 — Has the time expired in which this conviction could be used …

- Afterpattern block id: `894100` · type: `question` · Back button: yes
- Reached from: S24

**Field 1** — type `yesnoradio` · variable `___ivn_97` (M_ENHANC_EXPIRED is true)

```markdown
Has the time expired in which this conviction could be used to enhance a future crime?
```

**Field 2** — type `note` · variable `___ivn_99`
- **Show if:** (NOT `___ivn_97` (M_ENHANC_EXPIRED is true)) is truthy

```markdown
You are **not** eligible. You must wait until the conviction can no longer be used to enhance the penalty for a future crime.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Has the time expired in which this conviction could be used …] = Yes | S31 |
| [Has the time expired in which this conviction could be used …] = No | S16 |

---

## S31 — Any conviction for a misdemeanor, a violation or a traffic i…

- Afterpattern block id: `894101` · type: `question` · Back button: yes
- Reached from: S24, S30

**Body:**

```markdown
Any conviction for a misdemeanor, a violation or a traffic infraction can be expunged **EXCEPT** those that are:


A Sex Offense

or

A Crime Aganist A Child
```

**Field 1** — type `yesnoradio` · variable `___ivn_84` (M_SEX_OFF is true) · **required**

```markdown
Is your conviction for a crime a sex offense?
```

**Field 2** — type `yesnoradio` · variable `___ivn_85` (M_CHILD is true) · **required**

```markdown
Is your conviction a crime against a child?
```

**Field 3** — type `note` · variable `___ivn_86`
- **Show if:** `___ivn_84` (M_SEX_OFF is true) OR `___ivn_85` (M_CHILD is true)

```markdown
You are **not** eligible. Your conviction is  not eleigible to be expunged.
```

**Field 4** — type `note` · variable `___ivn_148`
- **Show if:** (NOT `___ivn_84` (M_SEX_OFF is true)) AND (NOT `___ivn_85` (M_CHILD is true))

```markdown
YOUR ARE ELIGIBLE FOR AN EXPUNGEMENT.


TO OBTAIN AN EXPUNGEMENT YOU WILL HAVE TO HAVE A CERTIFICATE FROM THE KENTUCKY STATE POLICE. IT COSTS $40. TO LEARN HOW TO ORDER THAT CERTIFICATE CLICK [\*\*HERE](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx)\*\* AND GO TO THE "STEPS TO OBTAIN AN EXPUNGEMENT CERTIFICATION." THE CERTIFICATE COULD TAKE UP TO 90 DAYS OR MORE TO ARRIVE. YOU CAN COPY ONE CERTIFICATE AND USE IT IN MULTIPLE CASES.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO [ExpungeKY.com](https://expungeky.com) AND CLICK ON "CREATE A PETITION."
```

**Field 5** — type `checkboxes` · variable `___ivn_225` (M_Want_Printout)
- **Show if:** (NOT `___ivn_84` (M_SEX_OFF is true)) AND (NOT `___ivn_85` (M_CHILD is true))

```markdown
Would you like a printout of your answers?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes |

- Default: `{"Yes": false}`

**Field 6** — type `text` · variable `___ivn_227` (M_Printout_Case_Id)
- **Show if:** (`___ivn_225` (M_Want_Printout) has checked box "Yes") is truthy

```markdown
Would you like to identify this case on your answer sheet. If so type the information below. It can be as general as "sholifting case." Otherwise leave this blank
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Is your conviction for a crime a sex offense?] = Yes; [Is your conviction a crime against a child?] = Yes | S16 |
| [Is your conviction for a crime a sex offense?] = Yes; [Is your conviction a crime against a child?] = No | S16 |
| [Is your conviction for a crime a sex offense?] = No; [Is your conviction a crime against a child?] = Yes | S16 |
| [Is your conviction for a crime a sex offense?] = No; [Is your conviction a crime against a child?] = No; [checkbox vn_225] = unchecked | S16 |
| [Is your conviction for a crime a sex offense?] = No; [Is your conviction a crime against a child?] = No; [checkbox vn_225] = checked: Yes; [Would you like to identify this case on your answer sheet. I…] = (text) | S36 (when earlier answers: M_IS_ENHANC is true=true, M_FIN_SENT_5Yrs is true=null, M_VOID is true=true, M_ENHANC_EXPIRED is true=true); S37 (when earlier answers: M_IS_ENHANC is true=false, M_FIN_SENT_5Yrs is true=null, M_VOID is true=true, M_ENHANC_EXPIRED is true=null); S38 (when earlier answers: M_IS_ENHANC is true=true, M_FIN_SENT_5Yrs is true=true, M_VOID is true=false, M_ENHANC_EXPIRED is true=true); S39 (when earlier answers: M_IS_ENHANC is true=false, M_FIN_SENT_5Yrs is true=true, M_VOID is true=false, M_ENHANC_EXPIRED is true=null) |

---

## S32 — You have said that your case was dismissed with prejudice, t…

- Afterpattern block id: `894113` · type: `question` · Back button: yes
- Reached from: S26

**Body:**

```markdown
You have said that your case was  dismissed with prejudice, that there are no futher proceedings pending and it was not part of a plea deal.
```

**Field 1** — type `yesnoradio` · variable `___ivn_42` (NC_DWP_60_Days is true) · **required**

```markdown
Did  your case end more than 60 days ago?
```

**Field 2** — type `note` · variable `___ivn_43`
- **Show if:** `___ivn_42` (NC_DWP_60_Days is true) is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGEMENT.


THERE ARE NO FEES TO FILE FOR, OR OBTAIN, THE EXPUNEMENT OF A CHARGE THAT WAS DISMISSED  WITH PREJUDICE.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS YOU CAN RETURN TO [ExpungeKY.com](https://expungeky.com)
```

**Field 3** — type `note` · variable `___ivn_46`
- **Show if:** (NOT `___ivn_42` (NC_DWP_60_Days is true)) is truthy

```markdown
You are  not entitlle to an expungement. You must wait until the 60 days have passsed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did your case end more than 60 days ago?] = Yes | S16 |
| [Did your case end more than 60 days ago?] = No | S16 |

---

## S33 — You have said that your case was a felony, was dismissed wit…

- Afterpattern block id: `894117` · type: `question` · Back button: yes
- Reached from: S27

**Body:**

```markdown
You have said that your case was  a felony, was dismissed without prejudice, and that there are no futher proceedings pending.
```

**Field 1** — type `yesnoradio` · variable `___ivn_57` (NC_DWOP_3YEARS is true) · **required**

```markdown
Did  your case end more than 3 years ago?
```

**Field 2** — type `note` · variable `___ivn_58`
- **Show if:** `___ivn_57` (NC_DWOP_3YEARS is true) is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGEMENT.


THERE ARE NO FEES TO FILE FOR, OR OBTAIN, THE EXPUNEMENT OF A CHARGE THAT WAS DISMISSED WITHOUT PREJUDICE.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS RETURN TO [ExpungeKY.com.](https://expungeky.com)
```

**Field 3** — type `note` · variable `___ivn_59`
- **Show if:** (NOT `___ivn_57` (NC_DWOP_3YEARS is true)) is truthy

```markdown
You are not entitled to an expungement. You must wait until the 3 years have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did your case end more than 3 years ago?] = Yes | S16 |
| [Did your case end more than 3 years ago?] = No | S16 |

---

## S34 — You have said that your case was a misdemeanor or lesser cha…

- Afterpattern block id: `894118` · type: `question` · Back button: yes
- Reached from: S27

**Body:**

```markdown
You have said that your case was  a misdemeanor or lesser charge, was dismissed without prejudice, and that there are no futher proceedings pending.
```

**Field 1** — type `yesnoradio` · variable `___ivn_193` (NC_DWOP_M_1YR is true) · **required**

```markdown
Did  your case end more than 1 year ago?
```

**Field 2** — type `note` · variable `___ivn_194`
- **Show if:** `___ivn_193` (NC_DWOP_M_1YR is true) is truthy

```markdown
YOU ARE ENTITLED TO AN EXPUNGEMENT.


THERE ARE NO FEES TO FILE FOR, OR OBTAIN, THE EXPUNEMENT OF A CHARGE THAT WAS DISMISSED WITHOUT PREJUDICE.


TO VIEW AN APP THAT WILL HELP YOU COMPLETE THE NECESSAY FORMS RETURN TO [ExpungeKY.com](https://expungeky.com/).
```

**Field 3** — type `note` · variable `___ivn_195`
- **Show if:** (NOT `___ivn_193` (NC_DWOP_M_1YR is true)) is truthy

```markdown
You are not entitled to an expungement. You must wait until a year has passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did your case end more than 1 year ago?] = Yes | S16 |
| [Did your case end more than 1 year ago?] = No | S16 |

---

## S35 — Thank you for using this app. Your session is complete.

- Afterpattern block id: `session-end` · type: `final` · Back button: yes
- Reached from: S29

**Body:**

```markdown
Thank you for using this app. Your session is complete.
```

*End of app.*

---

## S36 — Here is your questionaire/answers printout. Be sure to downl…

- Afterpattern block id: `894104` · type: `info` · Back button: yes
- Reached from: S31

**Body:**

```markdown
Here is your questionaire/answers printout.  Be sure to download or print it before closing the browser window.  No copy is saved in the App. You may of course use this app again. Click to get your printout.
```

**Field 1** — type `acknowledgement` · variable `___ivn_239` (M_Here_Prt_V__E is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **List_of_Answers_Misdemeanors(Voided_Enhanceable_Charges)** (Afterpattern template id 20567, global id 7); download file name pattern: `TEST LABEL ---List_of_Answers_Misdemeanors`
  - Sample output (filled with test answers): [block894104__List_of_Answers_Misdemeanors(Voided_Enhanceable_Charges).pdf](generated-samples/block894104__List_of_Answers_Misdemeanors%28Voided_Enhanceable_Charges%29.pdf) · extracted text: [block894104__List_of_Answers_Misdemeanors(Voided_Enhanceable_Charges).pdf.txt](generated-samples/block894104__List_of_Answers_Misdemeanors%28Voided_Enhanceable_Charges%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S37 — Here is your questionaire/answers printout. Be sure to downl…

- Afterpattern block id: `894103` · type: `info` · Back button: yes
- Reached from: S31

**Body:**

```markdown
Here is your questionaire/answers printout. Be sure to download or print it before closing the browser window.  No copy is saved in the App. You may of course use this app again. Click to get your printout.
```

**Field 1** — type `acknowledgement` · variable `___ivn_241` (M_ is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **List_of_Answers_Misdemeanors(Voided_No_Enhanceable_Charges)** (Afterpattern template id 20569, global id 6); download file name pattern: `TEST LABEL --List_of_Answers_Misdemeanors`
  - Sample output (filled with test answers): [block894103__List_of_Answers_Misdemeanors(Voided_No_Enhanceable_Charges).pdf](generated-samples/block894103__List_of_Answers_Misdemeanors%28Voided_No_Enhanceable_Charges%29.pdf) · extracted text: [block894103__List_of_Answers_Misdemeanors(Voided_No_Enhanceable_Charges).pdf.txt](generated-samples/block894103__List_of_Answers_Misdemeanors%28Voided_No_Enhanceable_Charges%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S38 — Here is your questionaire/answers printout. Be sure to downl…

- Afterpattern block id: `894105` · type: `info` · Back button: yes
- Reached from: S31

**Body:**

```markdown
Here is your questionaire/answers printout. Be sure to download or print it before closing the browser window.  No copy is saved in the App. You may of course use this app again. Click to get your printout.
```

**Field 1** — type `acknowledgement` · variable `___ivn_237` (variable_35_1 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **List_of_Answers_Misdemeanors(No_Voided _Enhanceable_Charges)** (Afterpattern template id 20565, global id 5); download file name pattern: `TEST LABEL --List_of_Answers_Misdemeanors`
  - Sample output (filled with test answers): [block894105__List_of_Answers_Misdemeanors(No_Voided__Enhanceable_Charges).pdf](generated-samples/block894105__List_of_Answers_Misdemeanors%28No_Voided__Enhanceable_Charges%29.pdf) · extracted text: [block894105__List_of_Answers_Misdemeanors(No_Voided__Enhanceable_Charges).pdf.txt](generated-samples/block894105__List_of_Answers_Misdemeanors%28No_Voided__Enhanceable_Charges%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S39 — Here is your questionaire/answers printout. Be sure to downl…

- Afterpattern block id: `894102` · type: `info` · Back button: yes
- Reached from: S31

**Body:**

```markdown
Here is your questionaire/answers printout.  Be sure to download or print it before closing the browser window.  No copy is saved in the App. You may of course use this app again. Click to get your printout.
```

**Field 1** — type `acknowledgement` · variable `___ivn_229` (M_HERE_PRT_NV_NE is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **List_of_Answers_Misdemeanors(No_Voided_No_Enhace Charges)** (Afterpattern template id 20566, global id 4); download file name pattern: `TEST LABEL --List_of_Answers_Misdemeanors`
  - Sample output (filled with test answers): [block894102__List_of_Answers_Misdemeanors(No_Voided_No_Enhace_Charges).pdf](generated-samples/block894102__List_of_Answers_Misdemeanors%28No_Voided_No_Enhace_Charges%29.pdf) · extracted text: [block894102__List_of_Answers_Misdemeanors(No_Voided_No_Enhace_Charges).pdf.txt](generated-samples/block894102__List_of_Answers_Misdemeanors%28No_Voided_No_Enhace_Charges%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---
