# Kentucky Create-a-Petition App — flow diagram

Generated from every transition observed while exhaustively submitting each possible answer on each screen. Node ids match the `Sxx` screen numbers in [screens.md](screens.md). Edge labels summarize the answer.

```mermaid
flowchart TD
  S01["S01: WELCOME TO THE KENTUCKY EXPUNGEMENT APP If you are practicin…"]
  S02["S02: The First step is to fill in information about yourself: The…"]
  S03["S03: It is not necessary to have a lawyer. But if you have a lawy…"]
  S04["S04: Skip directly to answering questions If you are familiar wit…"]
  S05["S05: Here's what you've done so far. You can use the 'Back' butto…"]
  S06["S06: This program is built around three different forms. They are…"]
  S07["S07: Now you'll begin filling out the second part of the petition…"]
  S08["S08: GETTING STARTED What is your criminal record? If you have a …"]
  S09["S09: Infomation on your case Answer these questions with informat…"]
  S10["S10: Information on your case and arrest Give the following infor…"]
  S11["S11: The Court and Your Arrest. Answer these questions with infor…"]
  S12["S12: What type of petition should You file. Regardless of the cha…"]
  S13["S13: Charges and Convictions Now list the charges and convictions…"]
  S14["S14: Charges Now list the charges in the case. If the name is too…"]
  S15["S15: This is what your petition looks like so far."]
  S16["S16: Charges and convictions Now list the charges and convictions…"]
  S17["S17: This is your petition looks file so far."]
  S18["S18: How do I file my petition? What if my convictions are in dif…"]
  S19["S19: Lower Court Most cases with a felony conviction start in Dis…"]
  S20["S20: This is what your petition looks like so far."]
  S21["S21: Other Court If your case was in another court that court sho…"]
  S22["S22: This what your petition looks like so far."]
  S23["S23: Another Court If your case was in another court that court s…"]
  S24["S24: This is what your petition looks like so far."]
  S25["S25: Answer the following questions regarding the lower court pro…"]
  S26["S26: One way your conviction could be eligible for expungement is…"]
  S27["S27: You have stated your case ended without a conviction."]
  S28["S28: Information about other case Answer these questions about yo…"]
  S29["S29: Particulars of Case in the other Court Since your case was i…"]
  S30["S30: Most convictions end with a punishment, probation, or both. …"]
  S31["S31: This is what your petition looks like so far."]
  S32["S32: Agencies List all agencies that that might have a record of …"]
  S33["S33: Certain Felony convictions are specificlly listed and can be…"]
  S34["S34: When were you acquitted? You have indicated that you were ac…"]
  S35["S35: Dismissed Case-Plea deal You have stated that your case was …"]
  S36["S36: Grand jury six months ago You have stated that your case was…"]
  S37["S37: Deferred Prosecution You have indicated that prosecution in …"]
  S38["S38: This is what your petition looks like so far."]
  S39["S39: This is what your petition looks like so far."]
  S40["S40: There is a procedure 'called void and seal' that is very sim…"]
  S41["S41: Affirmations When you sign the petition you will be affirm c…"]
  S42["S42: This is what your petition looks like so far."]
  S43["S43: In July 2023 it became much easier to expunge multiple felon…"]
  S44["S44: If you don't have a pardon this form can only be used to exp…"]
  S45["S45: Acquittal After July 14, 2020-Stop You have stated that your…"]
  S46["S46: Agencies List all agencies that that might have a record of …"]
  S47["S47: If you want to create another petition click '+add.' If you …"]
  S48["S48: Before oa after July 15, 2020 You have stated that your case…"]
  S49["S49: Felony or Misdemeanor You have stated that your case was dis…"]
  S50["S50: List the Names of Victims, if any, and person with relevnt i…"]
  S51["S51: Did you you finish your sentence or probation or conditional…"]
  S52["S52: Here is what your petition looks like so far."]
  S53["S53: The End-- Your Felony Expungement Petitiion Click below for …"]
  S54["S54: You have said you want to expunge more than one felony in th…"]
  S55["S55: Even if your conviction is a class D felony, certain serious…"]
  S56["S56: Acquittal 60 days go"]
  S57["S57: The End-- Your Non-Conviction Expungement Petitiion Click be…"]
  S58["S58: Here's what your petition looks like so far."]
  S59["S59: In Jefferson County Jefferson County District Court requires…"]
  S60["S60: Want to stop You have stated that your charge was dismissed …"]
  S61["S61: No Pending charges When the Legislature amended the statute …"]
  S62["S62: Three years ago You have stated that your charge was a felon…"]
  S63["S63: One year ago You have stated that your charge was a misdemea…"]
  S64["S64: Agencies List all agencies that that might have a record of …"]
  S65["S65: Some Additional Information about you. It is important that …"]
  S66["S66: Do you want to expunge more than one felony conviction in th…"]
  S67["S67: Redocket form Here is the redocket form Jefferson District C…"]
  S68["S68: In Forma Pauperus A Motion to proceed In Forma Pauperus seek…"]
  S69["S69: Sixty days You have stated that your case was dismissed with…"]
  S70["S70: Affirmations Remember : When you sign the petition you will …"]
  S71["S71: This is how your petition looks so far."]
  S72["S72: This is what your petition looks like so far."]
  S73["S73: Here is your motion to Proceed In Forma pauperus."]
  S74["S74: Now that you have completed the required forms you need to f…"]
  S75["S75: The End-- Your Misdemeanor Expungement Petitiion Click below…"]
  S76["S76: Feedback Request We would appreciate your feedback. Particul…"]
  S77["S77: Hopefully, you have found this app useful."]
  S78["S78: Thank you for using this app. Your session is complete."]
  S01 -->|"Continue"| S02
  S02 -->|"Your Full Name = (text); Your Street Address = (text); Your "| S03
  S03 -->|"2 answer combos"| S04
  S04 -->|"checkbox vn_620 = unchecked"| S06
  S06 -->|"Continue"| S08
  S08 -->|"Continue"| S12
  S12 -->|"Continue"| S18
  S18 -->|"Continue"| S07
  S07 -->|"Choose one type of case = Felony"| S09
  S09 -->|"2 answer combos"| S13
  S13 -->|"What is the first charge = (text); List additional convictio"| S19
  S19 -->|"Were there lower court proceedings connected with your felon"| S25
  S25 -->|"What was the case Number = (text); List all charges in the D"| S26
  S26 -->|"Have you received a pardon from the Governor? = Yes"| S32
  S32 -->|"Agencies = (text); checkbox vn_634 = unchecked"| S41
  S41 -->|"14 answer combos"| S47
  S47 -->|"Continue (end loop)"| S59
  S59 -->|"Are any of your cases in Jefferson County District Court? = "| S67
  S67 -->|"Continue"| S68
  S68 -->|"Do you want a Motion to Proceed In Forma Pauperus? = Yes"| S73
  S73 -->|"Continue"| S74
  S74 -->|"Continue"| S76
  S76 -->|"Will you supply feedback? = No"| S77
  S77 -->|"Continue"| S78
  S68 -->|"Do you want a Motion to Proceed In Forma Pauperus? = No"| S74
  S59 -->|"Are any of your cases in Jefferson County District Court? = "| S68
  S41 -->|"16 answer combos"| S52
  S52 -->|"Continue"| S47
  S41 -->|"2 answer combos"| S53
  S53 -->|"Continue"| S47
  S32 -->|"Agencies = (text); checkbox vn_634 = checked: Yes."| S42
  S42 -->|"Continue"| S41
  S26 -->|"Have you received a pardon from the Governor? = No"| S33
  S33 -->|"Are all of your felony convictions on this list? = Yes"| S43
  S43 -->|"Do you want to expunge more than one felony conviction in th"| S54
  S54 -->|"Are your convictions a series arising from a single incident"| S32
  S54 -->|"Are your convictions a series arising from a single incident"| S65
  S65 -->|"Did you complete any rehabilitative activities/programs in p"| S32
  S65 -->|"Did you complete any rehabilitative activities/programs in p"| S72
  S72 -->|"Continue"| S32
  S43 -->|"Do you want to expunge more than one felony conviction in th"| S32
  S33 -->|"Are all of your felony convictions on this list? = No"| S44
  S44 -->|"Is your conviction a clas D felony? = Yes"| S55
  S55 -->|"Does your cconviction have any of the above features? = Yes"| S47
  S55 -->|"Does your cconviction have any of the above features? = No"| S66
  S66 -->|"2 answer combos"| S65
  S44 -->|"Is your conviction a clas D felony? = No"| S47
  S25 -->|"What was the case Number = (text); List all charges in the D"| S31
  S31 -->|"Continue"| S26
  S19 -->|"Were there lower court proceedings connected with your felon"| S26
  S13 -->|"What is the first charge = (text); List additional convictio"| S20
  S20 -->|"Continue"| S19
  S04 -->|"checkbox vn_620 = checked: Yes"| S07
  S03 -->|"2 answer combos"| S05
  S05 -->|"Continue"| S04
  S07 -->|"Choose one type of case = Non Conviction"| S10
  S10 -->|"2 answer combos"| S14
  S14 -->|"What was the first charge? = (text); If there was more than "| S21
  S21 -->|"checkbox 299462 = unchecked"| S27
  S27 -->|"Exactly how did your case end? = Acquittal"| S34
  S34 -->|"Was your acquittal after July 14, 2020? = Yes"| S45
  S45 -->|"Do you wish to stop this app and check to see if your case h"| S47
  S45 -->|"Do you wish to stop this app and check to see if your case h"| S56
  S56 -->|"2 answer combos"| S46
  S46 -->|"(no label) = (text); checkbox vn_670 = unchecked"| S57
  S57 -->|"Continue"| S47
  S46 -->|"(no label) = (text); checkbox vn_670 = checked: Yes"| S58
  S58 -->|"Continue"| S57
  S34 -->|"Was your acquittal after July 14, 2020? = No"| S46
  S27 -->|"2 answer combos"| S35
  S35 -->|"Was that case dismissed in return for you pleading guilty to"| S47
  S35 -->|"Was that case dismissed in return for you pleading guilty to"| S48
  S48 -->|"Was your Dismissal with prejudice after July 14, 2020? = Yes"| S60
  S60 -->|"Do you wish to stop this app and check to see if your case h"| S47
  S60 -->|"Do you wish to stop this app and check to see if your case h"| S69
  S69 -->|"2 answer combos"| S61
  S61 -->|"2 answer combos"| S47
  S61 -->|"Are there any pending charges or further proceedings in your"| S46
  S48 -->|"Was your Dismissal with prejudice after July 14, 2020? = No"| S61
  S35 -->|"Was that case dismissed in return for you pleading guilty to"| S49
  S49 -->|"What type of case did you have? = Felony"| S62
  S62 -->|"Was your case dismissed more than 3 years ago? = Yes"| S61
  S62 -->|"Was your case dismissed more than 3 years ago? = No"| S47
  S49 -->|"What type of case did you have? = Misdemeanor"| S63
  S63 -->|"Was your case dismissed more than 1 year ago? = Yes"| S61
  S63 -->|"Was your case dismissed more than 1 year ago? = No"| S47
  S27 -->|"Exactly how did your case end? = Ref_GJ"| S36
  S36 -->|"Was your case referred to the Grand Jury more than 6 months "| S46
  S36 -->|"Was your case referred to the Grand Jury more than 6 months "| S47
  S27 -->|"Exactly how did your case end? = NC_Deferred"| S37
  S37 -->|"Continue"| S47
  S21 -->|"checkbox 299462 = checked: yes"| S28
  S28 -->|"What was the case number = (text); What was your first charg"| S27
  S28 -->|"What was the case number = (text); What was your first charg"| S38
  S14 -->|"What was the first charge? = (text); If there was more than "| S22
  S22 -->|"Continue"| S21
  S10 -->|"2 answer combos"| S15
  S15 -->|"Continue"| S14
  S38 -->|"Continue"| S27
  S07 -->|"Choose one type of case = Misdemeanor"| S11
  S11 -->|"2 answer combos"| S16
  S16 -->|"What was the first charge. = (text); List additional convict"| S23
  S23 -->|"Was your case ever in another court? = Yes"| S29
  S29 -->|"What was the case number in that court? = (text); What was t"| S30
  S30 -->|"2 answer combos"| S40
  S40 -->|"2 answer combos"| S50
  S50 -->|"List name and addresses of any victims: = (text); List name "| S64
  S64 -->|"(no label) = (text); checkbox vn_653 = unchecked"| S70
  S70 -->|"22 answer combos"| S47
  S70 -->|"2 answer combos"| S75
  S75 -->|"Continue"| S47
  S64 -->|"(no label) = (text); checkbox vn_653 = checked: Yes"| S71
  S71 -->|"Continue"| S70
  S40 -->|"Was you conviction voided and sealed? = No"| S51
  S51 -->|"Did you you finish your sentence or probation or conditional"| S50
  S51 -->|"Did you you finish your sentence or probation or conditional"| S47
  S29 -->|"What was the case number in that court? = (text); What was t"| S39
  S39 -->|"Continue"| S30
  S23 -->|"Was your case ever in another court? = No"| S30
  S16 -->|"What was the first charge. = (text); List additional convict"| S24
  S24 -->|"Continue"| S23
  S11 -->|"2 answer combos"| S17
  S17 -->|"Continue"| S16
  S52 -->|"Continue"| S53
```
