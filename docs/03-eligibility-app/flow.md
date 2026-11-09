# Kentucky Expungement Eligibility App — flow diagram

Generated from every transition observed while exhaustively submitting each possible answer on each screen. Node ids match the `Sxx` screen numbers in [screens.md](screens.md). Edge labels summarize the answer.

```mermaid
flowchart TD
  S01["S01: CAN YOUR CHARGE OR CONVICTION BE EXPUNGED i.e. ERASED ? Answ…"]
  S02["S02: What kind of record do you want to expunge?"]
  S03["S03: Have you received a full Pardon from the governor?"]
  S04["S04: There is a process for certain drug charges, called void and…"]
  S05["S05: After a specified length of time virtually all charges that …"]
  S06["S06: Only three more questions."]
  S07["S07: You may expunge any class D felony including a crime committ…"]
  S08["S08: To expunge a misdemeanor conviction you must have a pretty c…"]
  S09["S09: Did you finish your sentence or probation more than 5 years …"]
  S10["S10: An amendment to the expungement statute which took effect Ju…"]
  S11["S11: An amendment to the expungement statute which took effect Ju…"]
  S12["S12: You have answered that your case was dismissed without preju…"]
  S13["S13: You have answered that your case was referred to the Grand J…"]
  S14["S14: If your case is over, but it didn't end with one of the outc…"]
  S15["S15: To expunge a conviction you must have a pretty clean slate f…"]
  S16["S16: Do you want to check another charge or conviction? If so cli…"]
  S17["S17: If you would like to check to see if you have any pending ca…"]
  S18["S18: You have answered that you were aquitted."]
  S19["S19: You have answered that your charge was dismissed with prejud…"]
  S20["S20: You have answered that your charge was dismissed without pre…"]
  S21["S21: You have said that your case was referred to the Grand Jury …"]
  S22["S22: Only one more question. If you would like to check to see if…"]
  S23["S23: We would appreciate your feedback. Particularly if you have …"]
  S24["S24: Convictions in certain cases can be used to increase the pun…"]
  S25["S25: You have said that you were acquitted and that there are no …"]
  S26["S26: You have answered that your charge was dismissed with prejud…"]
  S27["S27: You have said that your case was dismissed without prejudice…"]
  S28["S28: Click the icon below for your completed felony questionnaire…"]
  S29["S29: Hope you have found this program useful."]
  S30["S30: Has the time expired in which this conviction could be used …"]
  S31["S31: Any conviction for a misdemeanor, a violation or a traffic i…"]
  S32["S32: You have said that your case was dismissed with prejudice, t…"]
  S33["S33: You have said that your case was a felony, was dismissed wit…"]
  S34["S34: You have said that your case was a misdemeanor or lesser cha…"]
  S35["S35: Thank you for using this app. Your session is complete."]
  S36["S36: Here is your questionaire/answers printout. Be sure to downl…"]
  S37["S37: Here is your questionaire/answers printout. Be sure to downl…"]
  S38["S38: Here is your questionaire/answers printout. Be sure to downl…"]
  S39["S39: Here is your questionaire/answers printout. Be sure to downl…"]
  S01 -->|"Continue"| S02
  S02 -->|"What kind of record do you want to expunge? = F_Guilty"| S03
  S03 -->|"Have you received a full Pardon from the governor? = Yes"| S06
  S06 -->|"Did you finish your sentence or probation more than 5 years "| S15
  S15 -->|"Have you been convicted of a felony or misdemeanor in the pa"| S16
  S16 -->|"Continue (end loop)"| S23
  S23 -->|"checkbox vn_127 = unchecked"| S29
  S29 -->|"Continue"| S35
  S15 -->|"Have you been convicted of a felony or misdemeanor in the pa"| S22
  S22 -->|"2 answer combos"| S16
  S22 -->|"Do you have any pending misdemeanor or felony charges? = No;"| S28
  S28 -->|"Continue"| S16
  S06 -->|"Did you finish your sentence or probation more than 5 years "| S16
  S03 -->|"Have you received a full Pardon from the governor? = No"| S07
  S07 -->|"Is your offense one of the seven excluded offenses listed ab"| S16
  S07 -->|"Is your offense one of the seven excluded offenses listed ab"| S06
  S02 -->|"What kind of record do you want to expunge? = M_Guilty"| S04
  S04 -->|"Has your conviction been voided and Sealed? = Yes"| S08
  S08 -->|"Have you been convicted of a felony or misdemeanor in the pa"| S16
  S08 -->|"Have you been convicted of a felony or misdemeanor in the pa"| S17
  S17 -->|"Do you have any pending misdemeanor or felony charges? = Yes"| S16
  S17 -->|"Do you have any pending misdemeanor or felony charges? = No"| S24
  S24 -->|"Is your conviction one that could be used to increase the pe"| S30
  S30 -->|"Has the time expired in which this conviction could be used "| S31
  S31 -->|"4 answer combos"| S16
  S31 -->|"Is your conviction for a crime a sex offense? = No; Is your "| S36
  S36 -->|"Continue"| S16
  S30 -->|"Has the time expired in which this conviction could be used "| S16
  S24 -->|"Is your conviction one that could be used to increase the pe"| S31
  S31 -->|"Is your conviction for a crime a sex offense? = No; Is your "| S37
  S37 -->|"Continue"| S16
  S04 -->|"Has your conviction been voided and Sealed? = No"| S09
  S09 -->|"Did you finish your sentence or probation more than 5 years "| S08
  S31 -->|"Is your conviction for a crime a sex offense? = No; Is your "| S38
  S38 -->|"Continue"| S16
  S31 -->|"Is your conviction for a crime a sex offense? = No; Is your "| S39
  S39 -->|"Continue"| S16
  S09 -->|"Did you finish your sentence or probation more than 5 years "| S16
  S02 -->|"What kind of record do you want to expunge? = NC"| S05
  S05 -->|"How did your charge finally end select one ? = NC_A"| S10
  S10 -->|"2 answer combos"| S18
  S18 -->|"Are there any further proceedings pending? = Yes"| S16
  S18 -->|"Are there any further proceedings pending? = No"| S25
  S25 -->|"2 answer combos"| S16
  S10 -->|"Was your acquittal entered after July 14, 2020 = Yes; checkb"| S16
  S05 -->|"How did your charge finally end select one ? = NC_DWP"| S11
  S11 -->|"2 answer combos"| S19
  S19 -->|"Are there any further proceedings pending? = Yes"| S16
  S19 -->|"Are there any further proceedings pending? = No"| S26
  S26 -->|"Was the dismissal of ths charge in exhange for you pleading "| S16
  S26 -->|"Was the dismissal of ths charge in exhange for you pleading "| S32
  S32 -->|"2 answer combos"| S16
  S11 -->|"Was your your case dismissed with prejudice after July 14, 2"| S16
  S05 -->|"How did your charge finally end select one ? = NC_DWOP"| S12
  S12 -->|"Are there any further proceedings pending? = Yes"| S16
  S12 -->|"Are there any further proceedings pending? = No"| S20
  S20 -->|"Was that dismissal of ths charge in exhange for you pleading"| S16
  S20 -->|"Was that dismissal of ths charge in exhange for you pleading"| S27
  S27 -->|"Was your charge a Felony, a Misdemeanor or less serious char"| S33
  S33 -->|"2 answer combos"| S16
  S27 -->|"Was your charge a Felony, a Misdemeanor or less serious char"| S34
  S34 -->|"2 answer combos"| S16
  S05 -->|"How did your charge finally end select one ? = NC_GJ"| S13
  S13 -->|"Are there any further proceedings pending? = Yes"| S16
  S13 -->|"Are there any further proceedings pending? = No"| S21
  S21 -->|"2 answer combos"| S16
  S05 -->|"How did your charge finally end select one ? = NC_Other"| S14
  S14 -->|"Continue"| S16
```
