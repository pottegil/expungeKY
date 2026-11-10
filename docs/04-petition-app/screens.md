# Kentucky Create-a-Petition App — every screen, verbatim

Entry URL: https://john-potter.app.law/kentucky-create-a-petition-1-1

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

## S01 — WELCOME TO THE KENTUCKY EXPUNGEMENT APP If you are practicin…

- Afterpattern block id: `1571027` · type: `question` · Back button: no

**Body:**

```markdown
# **WELCOME TO THE KENTUCKY EXPUNGEMENT APP**
## If you are practicing with this program, have at it. As they say, practice makes perfect.
## But  if you are preparing forms you plan to use in court, you should have a copy of your Kentucky State Police Certification handy and be familiar with it. If you would like to see a replica of a KSP Certification click [Here](https://expungeky.com/wp-content/uploads/2022/01/Replica_KSP_Certification1-03-22.pdf). If you don't already have a KSP Certification click [HERE](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) and select "Steps to Obtain an Expungement Certification" to find out how to obtain one.
## You do not need a KSP Certification to expunge a case that ended without a conviction, but you still have to know the particulars of your case (case name, case number, charges, etc.), which you can get by contacting the [Circuit Clerk](https://www.kycourts.gov/Courts/County-Information/Pages/default.aspx) in the county where the case arose.
## This program will use simple questions to walk you through the petitions, applications and orders needed to expunge eligible convictions and charges from your criminal record.
## This process should be able to handle the majority of eligible expungements.  However, some may fall into a gray area, in which case you should consider contacting a lawyer or getting other outside help. For example you should consider outside help if what you want to does not square with the opinion expressed in the KSP certification. Although they are not binding on a court, KSP certifications are most often correct, and if its opinion doesn't agree with your view of the situation, it is a red flag that you may need extra help.
## Let's start by getting the basics out of the way, infromation about you, and if you have one, your lawyer.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S02 |

---

## S02 — The First step is to fill in information about yourself: The…

- Afterpattern block id: `1571028` · type: `question` · Back button: yes
- Reached from: S01

**Body:**

```markdown
## **The First step is to fill in information about yourself:**
## These answers will be used in all petitions, and you should not have to enter the information again.
```

**Field 1** — type `text` · variable `___ivn_4` (Full_Name)

```markdown
Your Full Name
```
- min/max: 0.0 / 30.0

**Field 2** — type `text` · variable `___ivn_5` (Street_Address)

```markdown
Your Street Address
```
- min/max: None / 35.0

**Field 3** — type `text` · variable `___ivn_6` (City__State__Zip_Code)

```markdown
Your City, State, Zip Code
```
- min/max: None / 35.0

**Field 4** — type `text` · variable `___ivn_7` (Phone_Number)

```markdown
Your Phone Number
```
- min/max: None / 15.0

**Field 5** — type `text` · variable `___ivn_8` (DOB)

```markdown
Your Date of Birth.    **Note** - If you feel uncomfortable entering your date of birth, leave this answer blank. You can handwrite or  type the information in after you download the form.
```
- min/max: None / 12.0

**Field 6** — type `text` · variable `___ivn_9` (SSN)

```markdown
Your Social Security Number.     **Note** - If you feel uncomfortable entering your Social Security Number, leave this answer blank. You can handwrite or  type the information in after you download the form.
```
- min/max: None / 15.0

**Field 7** — type `text` · variable `___ivn_12` (Personal_Information)

```markdown
Any additional Information that would be helpful in identifying you (for example, prior names, maiden name, etc.). This question may be left blank.
```
- min/max: None / 40.0

**Field 8** — type `note` · variable `___ivn_13`

```markdown
Although you will be able to  return to these questions by using the "Back" button, please review the information to make sure it is correct before continuing as the information will be used in all petitions/applications.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Your Full Name] = (text); [Your Street Address] = (text); [Your City, State, Zip Code] = (text); [Your Phone Number] = (text); [Your Date of Birth. Note - If you feel uncomfortable enterin…] = (text); [Your Social Security Number. Note - If you feel uncomfortabl…] = (text); [Any additional Information that would be helpful in identify…] = (text) | S03 |

---

## S03 — It is not necessary to have a lawyer. But if you have a lawy…

- Afterpattern block id: `1571029` · type: `question` · Back button: yes
- Reached from: S02

**Body:**

```markdown
It is not necessary to have a lawyer.  But if you have a lawyer, the petition should reflect that fact.
```

**Field 1** — type `yesnoradio` · variable `___ivn_82` (Attorney is true) · **required**

```markdown
Do you have a lawyer?
```

**Field 2** — type `text` · variable `___ivn_196` (Attorney_Name_Address_Phone)
- **Show if:** `___ivn_82` (Attorney is true) is truthy

```markdown
What is your lawyer's name, Address and phone number?
```
- min/max: None / 120.0

**Field 3** — type `checkboxes` · variable `___ivn_599` (See_Sample) · **required**

```markdown
If you woulld like to see  your information on a sample petition Click below.   You will be able to use the "Back" button above to make corrections. You will not be able to make corrections to this information once you  move on to the next sectin. Of course, if you later discover an error you can start over, make electronic corrections once it is downloaded, and make handwritten corrections after the forms are printed.
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I would like to see the sample. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you have a lawyer?] = Yes; [What is your lawyer's name, Address and phone number?] = (text); [checkbox vn_599] = unchecked | S04 |
| [Do you have a lawyer?] = Yes; [What is your lawyer's name, Address and phone number?] = (text); [checkbox vn_599] = checked: Yes | S05 |
| [Do you have a lawyer?] = No; [checkbox vn_599] = unchecked | S04 |
| [Do you have a lawyer?] = No; [checkbox vn_599] = checked: Yes | S05 |

---

## S04 — Skip directly to answering questions If you are familiar wit…

- Afterpattern block id: `1571043` · type: `question` · Back button: yes
- Reached from: S03, S05

**Body:**

```markdown
**Skip directly to answering questions**


If you are familiar with this app or you just want to  skip the background information that follows in the next few pages and get started,  click below.


You can always come back or visit the Frequently Asked Questioons (FAQ) on the Menu if you have questions.
```

**Field 1** — type `checkboxes` · variable `___ivn_620` (Skip_to_Charges) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I would like to start entering information about my case |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [checkbox vn_620] = unchecked | S06 |
| [checkbox vn_620] = checked: Yes | S07 |

---

## S05 — Here's what you've done so far. You can use the "Back" butto…

- Afterpattern block id: `1571030` · type: `info` · Back button: yes
- Reached from: S03

**Body:**

```markdown
Here's what you've done so far. You can use the "Back" button above to make correcitons. This is a sample using the form for a misdemeanor conviction. Future samples will use your petition.
```

**Field 1** — type `acknowledgement` · variable `___ivn_604` (Get Sample_Petition is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Sample_Petition** (Afterpattern template id 30930, global id 10); download file name pattern: `Sample Petition`
  - Sample output (filled with test answers): [block1571030__Sample_Petition.pdf](generated-samples/block1571030__Sample_Petition.pdf) · extracted text: [block1571030__Sample_Petition.pdf.txt](generated-samples/block1571030__Sample_Petition.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S04 |

---

## S06 — This program is built around three different forms. They are…

- Afterpattern block id: `1571044` · type: `question` · Back button: yes
- Reached from: S04

**Body:**

```markdown
## **This program is built around three different forms.**
## They are:
## 1. An application to expunge conviction(s) for **class D felonies**. A felony is a crime with a penalty of 1-5 years in prison.  A felony remains a felony even if you are probated and do not go to prison.   If you want to see a blank set of forms, click [Here](https://expungeky.com/wp-content/uploads/2020/08/Felony-1-Set.pdf).
## Note: This form also covers any crime, even if more serious than a class D felony, for which you have received a full pardon from the governor.  Pardons are relatively rare and are not the same as the restoration of your civil rights.  For more information on the restoration of civil rights, click [Here](https://corrections.ky.gov/Probation-and-Parole/Pages/CivilRights.aspx) or [Here](https://civilrightsrestoration.ky.gov/Pages/home.aspx) (Do not overlook the tabs across the top, particularly the "Check Your Status" or "Can You Vote?" buttons).
## Starting June 29, 2023 it has been possible to expunge more than one qualifying felony.
## 2.  A petition to expunge convictions for **misdemeanors** and lesser offenses.  A misdemeanor is a crime with a maximum penalty of 12 months in jail.  A misdemeanor remains a misdemeanor even if you are probated and do not go to jail.   If you want to see a blank form, click [Here](https://expungeky.com/wp-content/uploads/2020/08/Misdemeanor-1-Set.pdf).
## 3. A petition to expunge the record of any charge that ended with **no conviction** - for example, if you were found not guilty or the charge was dismissed.  If you want to see a blank form, click [Here](https://expungeky.com/wp-content/uploads/2020/08/Non-Conviction-1-Set.pdf).
## Starting July 15, 2020 certain cases involving felonies and misdemeanors that end completely through an aquittal or a dimissal with prejudice should be expunged automatically after 30 days unless you object.  Charges ending prior to July 15, 2020 and minor charges after that date will not be expunged automatically. To learn more, click [Here](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) and then select "Auto Expungement."
##
## The information needed for each form falls into two categories.  The first category is information about you (name, address, etc.).  This information is the same in all petitions, and you will only have to enter it once. You have already entered that information and it will be the same for every petition. The second category is information about the particular case you want to expunge (case number, charge, etc.).  This information will change with each petition.
## With this program you will be able to create the form(s) necessary for all three types of expungements.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S08 |

---

## S07 — Now you'll begin filling out the second part of the petition…

- Afterpattern block id: `1571048` · type: `question` · Back button: yes
- Reached from: S04, S18

**Body:**

```markdown
## **Now you'll begin filling out the second part of the petition, the one that describes  the convictions or charges you want to expunge.**



## Consider what type of case you want expunged - a case with a felony conviction being the most serious conviction, a case with a misdemeanor conviction being the  most serious conviction or a case where there was no conviction.
## If you need assistance is what type crime (Felony, Misdemeanor, etc.)  you want expunged click [Here.](https://john-potter.app.law/find-out-what-your-charge-is)
## It is possible that your KSP certification will list cases for which there is incomplete information (for example no court number, charge or even county).  Do the best you can.  This usually happens only in the oldest cases, and  if no disposition is shown, a no conviction petition is the appropriate form.
##
## After you complete one case you will have the option to return to this screen and create a new petition.
```

**Field 1** — type `radio` · variable `___ivn_16` (Type_of_Expungement)

```markdown
**Choose one type of case**
```

| stored value | choice label (verbatim) |
|---|---|
| `Felony` | Case with a **Felony Conviction** |
| `Misdemeanor` | Case with a **Misdemeanor or Less Serious  Conviction** |
| `Non Conviction` | **Case with No Convictions** |

**Field 2** — type `note` · variable `___ivn_255`
- **Show if:** (`___ivn_16` (Type_of_Expungement) == "Non Conviction") is truthy

```markdown
**ADDITIONAL BACKGROUND**:


If you have worked with expungements in the past you may notice some recent changes regarding cases that ended without a conviction.


In 2020 a new law  loosened the requirements to expunge  cases that ended without  a conviction.


After July 14, 2020 Felony and Misdemeanor charges that end with an acquittal (that is you were found "Not Guilty" after a trial by a judge or jury) should automatically be expunged after 30 days. To see AOC explination, click [Here](https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) and select "Auto Expungement."


Similarly,  Felony and Misdemeanor charges that are dismissed with prejudice  should likewise automatically be expunged after 30 days provided 1) all of the charges in the case  were similarly dismissed and 2) the dismissal(s) was not in return for a plea in another case. See AOC explination, click [Here](https://www.kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) ](https://)[and select "Auto Expungement."



For cases that end with a dismissal without prejudice the waiting period has been reduced. If the charge was a felony, the period was reduced from 5 years to 3 years. If the charge was a misdemeanor or less, the waiting period was reduced from 5 years to 1 year.


If the case was submitted to the grand jury without further action the waiting period was reduced from 12 months to 6 months.


You can get a copy of the new automatic order (AOC 497.3 (Rev 7-20)) by clicking [HERE](https://expungeky.com/wp-content/uploads/2020/11/AOC-497.3-Rev-7-20-Order-Auto-ExpungeRE.pdf).

You can get a copy of the new law (KRS 431.076) by clicking [HERE](https://apps.legislature.ky.gov/law/statutes/statute.aspx?id=50191).

You can get a copy of the updated petition (AOC 397.2 (Rev 7-20)) and Order (AOC 497 (Rev 7-20)) by clicking [HERE](https://expungeky.com/wp-content/uploads/2020/08/Non-Conviction-1-Set.pdf).
```

**Field 3** — type `note` · variable `___ivn_3b4c0e0a309d4615948f083f54bea872`
- **Show if:** (`___ivn_16` (Type_of_Expungement) == "Felony") is truthy

```markdown
**Additional Background**


If you have worked with expungements in the past you may notice some recent changes regarding felony convictions.


In July 2023 there was a big change regarding felony expungements. Previously you were baically limitedd to expunging one felony. Unless the felonies all arose from single incident or were part of a series you could only expunge one. Now there is no limit on the number of expungements provided each qualifies as an eligible felony. This is a BIG change.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Choose one type of case] = "Felony" | S09 |
| [Choose one type of case] = "Non Conviction" | S10 |
| [Choose one type of case] = "Misdemeanor" | S11 |

---

## S08 — GETTING STARTED What is your criminal record? If you have a …

- Afterpattern block id: `1571045` · type: `info` · Back button: yes
- Reached from: S06

**Body:**

```markdown
## **GETTING STARTED**
## **What is your criminal record?**
## If you have a general idea of your criminal record and would like to see if you have a charge or a conviction that can be expunged you can look at these checklists.
## For cases with felony convictions, click [Here.](https://expungeky.com/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf)
## For cases with misdemeanor convictions, click [Here](https://expungeky.com/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf)[.](https://expungeky.com/wp-content/uploads/2020/06/APP-MISDEMEANOR-CHECK-LIST.pdf)
## For cases where there were no convictions, click [Here](https://expungeky.com/wp-content/uploads/2021/11/NON-CONVICTIONS-CHECKLIST.pdf).
## Or you can use the "[Do You Qualify](https://john-potter.app.law/kentucky-expungement-eligibility-app)" app at [ExpungeKY.com](https://expungeky.com/) (lower left section).
## The first step is not only knowing your criminal record generally, but having information about the particulars of each conviction or charge you want to expunge.
## You may be able to get a copy of your record at your local courthouse, but it will only cover charges in that county and "may" is the operative word.
## You can order a copy of your record from the Administrative Office of the Courts in Frankfort.  There is a $25 fee. Click [Here](https://kycourts.gov/AOC/Information-and-Technology/Pages/Background-Checks.aspx) to order.
## **However**, in order to expunge any conviction, either a felony or a misdemeanor, you are required to have a certification prepared by the Kentucky State Police.  This certification examines your criminal record and expresses an opinion  as to whether each conviction or charge can be expunged.
## The Kentucky Police prepare the certificates on a first-come-first-served basis and have a goal of preparing them within 90 days.  However, if there is difficulty retrieving the information for a particular certificate, it can take longer. As a result later requested certificates may sometimes arrive before earlier requested ones.  This certification costs $40 and can be ordered by mail or online.   To order your certification, click [Here](https://kycourts.gov/AOC/Information-and-Technology/Pages/Expungement.aspx) and then select "Steps to Obtain an Expungement Certification."
## You can contact the KSP certification office at the KSP main number (502-227-8700, choice #2) or by email (KSP.Expungements@ky.gov). If you would like to see a sample of a KSP certification click [Here](https://expungeky.com/wp-content/uploads/2022/01/Replica_KSP_Certification1-03-22.pdf).
## Since you will need to have a Kentucky State Police certificate to proceed with an expungement of any conviction, you should start this process by ordering a $40 KSP certificate and not bother with the $25 AOC record.  The expungement of dismissed charges does not require a certification.
## The KSP certificate states that it is only valid for 30 days.  You should try to file your petition in this time limit. However, neither this time limit nor its opinion is binding on a court.  The judge will make the final decision.  If this certification indicates that a conviction is not expungable and you believe it is, you should consider contacting the KSP office, or getting advice from an attorney or at an expungement clinic.
##
```

**Field 1** — type `acknowledgement` · variable `___ivn_588` (variable 35 is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S12 |

---

## S09 — Infomation on your case Answer these questions with informat…

- Afterpattern block id: `1571050` · type: `question` · Back button: yes
- Reached from: S07

**Body:**

```markdown
**Infomation on your case**


Answer these questions with information on the **FELONY** case you wish to expunge. First give information about the case and then about the charges.
```

**Field 1** — type `radio` · variable `___ivn_476` (F_Court) · **required**

```markdown
What **Court**  was your case in**?** This should be "Circuit."
```

| stored value | choice label (verbatim) |
|---|---|
| `CIRCUIT` | Circuit |
| `DISTRICT` | District |

**Field 2** — type `note` · variable `___ivn_f89f5f8d292142abbbb50783e0df88d8`
- **Show if:** (`___ivn_476` (F_Court) == "DISTRICT") is truthy

```markdown
DOUBLE CHECK YOUR ANSWER.

IF YOU HAVE A FELONY  CONVICTION IT HAD TO HAPPEN  IN CIRCUIT COURT.
```

**Field 3** — type `text` · variable `___ivn_22` (F_Case_Number)

```markdown
What is the Court **Case Number**?  This Number should take the form 00-CR-0123.
```
- min/max: None / 15.0

**Field 4** — type `text` · variable `___ivn_33` (F_County)

```markdown
What **County** was the Court in?
```
- min/max: None / 15.0

**Field 5** — type `text` · variable `___ivn_34` (F_Division)

```markdown
What **Division** was the Court?                           Leave Blank if you do not know.
```
- min/max: None / 15.0

**Field 6** — type `text` · variable `___ivn_35` (F_Jail_ID)

```markdown
What was your **Jail ID** number?                         Leave blank if you do not know.
```
- min/max: None / 12.0

**Field 7** — type `text` · variable `___ivn_36` (F_Arrest_Date)

```markdown
What was your **arrest or violation date**?           Leave blank if you do not know.
```
- min/max: None / 12.0

**Field 8** — type `text` · variable `___ivn_78` (F_Addl_Info_case)

```markdown
List any **additional Information** that would be helpful in identifying your case (for example, **a citation number is very, very helpful**).  The citation number can often be found in the material that accompanies the KSP certification. It is to your advantage to give as much information as possible because you want to make sure your record is accurately located.  You can have more than one citation number. For example, a citation for the crime itself and another if there were a later  bench warrant. This question may be left blank.
```
- min/max: None / 50.0

**Next screen:**

| answer submitted | → next |
|---|---|
| [What Court was your case in ? This should be "Circuit."] = "CIRCUIT"; [What is the Court Case Number ? This Number should take the …] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave Blank if you do not know.] = (text); [What was your Jail ID number? Leave blank if you do not know…] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [List any additional Information that would be helpful in ide…] = (text) | S13 |
| [What Court was your case in ? This should be "Circuit."] = "DISTRICT"; [What is the Court Case Number ? This Number should take the …] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave Blank if you do not know.] = (text); [What was your Jail ID number? Leave blank if you do not know…] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [List any additional Information that would be helpful in ide…] = (text) | S13 |

---

## S10 — Information on your case and arrest Give the following infor…

- Afterpattern block id: `1571098` · type: `question` · Back button: yes
- Reached from: S07

**Body:**

```markdown
**Information on your case and arrest**


Give the following information regarding your **NON-CONVICTION** Case. You will asked to list the charges in the next window.
```

**Field 1** — type `radio` · variable `___ivn_485` (NC_Court) · **required**

```markdown
**What Court was the case in?**   All Ciruit Court Case numbers are styled as: 12-CR-34567. Other case numbers (F,M,T) are in District Court.
```

| stored value | choice label (verbatim) |
|---|---|
| `DISTRICT` | DISTRICT |
| `CIRCUIT` | CIRCUIT |

**Field 2** — type `text` · variable `___ivn_121` (NC_Case_No)

```markdown
What is the **Case Numbe**r?
```
- min/max: None / 20.0

**Field 3** — type `text` · variable `___ivn_123` (NC_County)

```markdown
What **County** was the Court in?
```
- min/max: None / 20.0

**Field 4** — type `text` · variable `___ivn_124` (NC_Division)

```markdown
What **Division** of the Court was the Case in?              Leave blank if you do not know.
```
- min/max: None / 20.0

**Field 5** — type `text` · variable `___ivn_139` (NC_Arrest_Date)

```markdown
What was the Defendant's **arrest/violation Date**?Leave blank if you do not know.
```
- min/max: None / 15.0

**Field 6** — type `text` · variable `___ivn_138` (NC_jail_ID)

```markdown
What was the Defendant's **Jail ID number**?       Leave blsnk if you do not know.
```
- min/max: None / 15.0

**Field 7** — type `text` · variable `___ivn_131` (NC_Addition_Info)

```markdown
Is there any other information that would help identify the Defendant's case (for example, **a citation number is very, very helpful**).  If you have a KSP certification for example because you're also expunging a felony or misdemeanor conviction,  the citation number can usually be found in the material that accompanies the KSP certification. It is to your advantage to give as much information as possible because you want to make sure your record is accurately located.  So give the citation number if at all  possible. This question may be left blank.
```
- min/max: None / 50.0

**Field 8** — type `checkboxes` · variable `___ivn_662` (NC_Petition_Progress_Case) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you want to see how your petition is progressing click this box. |

- Default: `{"Yes": false}`

**Field 9** — type `note` · variable `___ivn_435`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Non-Conviction_Information) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [What Court was the case in? All Ciruit Court Case numbers ar…] = "DISTRICT"; [What is the Case Numbe r?] = (text); [What County was the Court in?] = (text); [What Division of the Court was the Case in? Leave blank if y…] = (text); [What was the Defendant's arrest/violation Date ?Leave blank …] = (text); [What was the Defendant's Jail ID number ? Leave blsnk if you…] = (text); [Is there any other information that would help identify the …] = (text); [checkbox vn_662] = unchecked | S14 |
| [What Court was the case in? All Ciruit Court Case numbers ar…] = "DISTRICT"; [What is the Case Numbe r?] = (text); [What County was the Court in?] = (text); [What Division of the Court was the Case in? Leave blank if y…] = (text); [What was the Defendant's arrest/violation Date ?Leave blank …] = (text); [What was the Defendant's Jail ID number ? Leave blsnk if you…] = (text); [Is there any other information that would help identify the …] = (text); [checkbox vn_662] = checked: Yes | S15 |
| [What Court was the case in? All Ciruit Court Case numbers ar…] = "CIRCUIT"; [What is the Case Numbe r?] = (text); [What County was the Court in?] = (text); [What Division of the Court was the Case in? Leave blank if y…] = (text); [What was the Defendant's arrest/violation Date ?Leave blank …] = (text); [What was the Defendant's Jail ID number ? Leave blsnk if you…] = (text); [Is there any other information that would help identify the …] = (text); [checkbox vn_662] = unchecked | S14 |
| [What Court was the case in? All Ciruit Court Case numbers ar…] = "CIRCUIT"; [What is the Case Numbe r?] = (text); [What County was the Court in?] = (text); [What Division of the Court was the Case in? Leave blank if y…] = (text); [What was the Defendant's arrest/violation Date ?Leave blank …] = (text); [What was the Defendant's Jail ID number ? Leave blsnk if you…] = (text); [Is there any other information that would help identify the …] = (text); [checkbox vn_662] = checked: Yes | S15 |

---

## S11 — The Court and Your Arrest. Answer these questions with infor…

- Afterpattern block id: `1571077` · type: `question` · Back button: yes
- Reached from: S07

**Body:**

```markdown
**The Court and Your Arrest.**


Answer these questions with information on the **MISDEMEANOR** case you wish to expunge.
```

**Field 1** — type `radio` · variable `___ivn_479` (M_Court) · **required**

```markdown
**What Court was the case in?**  Most Misdemeanor cases start and end in District Court, but a Circuit Court case can be resolved with a misdemeanor.  Circuit Court Case numbers are styled as: 12-CR-34567
```

| stored value | choice label (verbatim) |
|---|---|
| `CIRCUIT` | CIRCUIT |
| `DISTRICT` | DISTRICT |

**Field 2** — type `text` · variable `___ivn_87` (M_Case_Number)

```markdown
What is the Court **Case Number**?
```
- min/max: None / 15.0

**Field 3** — type `text` · variable `___ivn_89` (M_County)

```markdown
What **County** was the Court in?
```
- min/max: None / 15.0

**Field 4** — type `text` · variable `___ivn_90` (M_Division)

```markdown
What **Division** was the Court?                            Leave blank if you do not know.
```
- min/max: None / 15.0

**Field 5** — type `text` · variable `___ivn_92` (M_Arrest_Date)

```markdown
What was your **arrest or violation date**?             Leave blank if you do not know.
```
- min/max: None / 12.0

**Field 6** — type `text` · variable `___ivn_91` (M_Jail_ID)

```markdown
What was your **jail ID number**?                         Leave blank if you do not know.
```
- min/max: None / 12.0

**Field 7** — type `text` · variable `___ivn_404` (M_Addl_Case_Info)

```markdown
Any additional Information that would be helpful in identifying your case  (**for example, a citation number is very, very helpful)**.  The citation number can usually be found in the material that accompanies the KSP certification. It is to your advantage to give as much information as possible because you want to make sure your record is accurately located.  This question may be left blank.
```
- min/max: None / 50.0

**Field 8** — type `note` · variable `___ivn_429`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Misdemeanor_Information) and let me hear from you while it's fresh  in your mind. Thanks.
```

**Field 9** — type `checkboxes` · variable `___ivn_645` (M_Petition_Progress_Ct)

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you would like to see your petiton, click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What Court was the case in? Most Misdemeanor cases start and…] = "CIRCUIT"; [What is the Court Case Number ?] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave blank if you do not know.] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [What was your jail ID number ? Leave blank if you do not kno…] = (text); [Any additional Information that would be helpful in identify…] = (text); [checkbox vn_645] = unchecked | S16 |
| [What Court was the case in? Most Misdemeanor cases start and…] = "CIRCUIT"; [What is the Court Case Number ?] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave blank if you do not know.] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [What was your jail ID number ? Leave blank if you do not kno…] = (text); [Any additional Information that would be helpful in identify…] = (text); [checkbox vn_645] = checked: Yes | S17 |
| [What Court was the case in? Most Misdemeanor cases start and…] = "DISTRICT"; [What is the Court Case Number ?] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave blank if you do not know.] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [What was your jail ID number ? Leave blank if you do not kno…] = (text); [Any additional Information that would be helpful in identify…] = (text); [checkbox vn_645] = unchecked | S16 |
| [What Court was the case in? Most Misdemeanor cases start and…] = "DISTRICT"; [What is the Court Case Number ?] = (text); [What County was the Court in?] = (text); [What Division was the Court? Leave blank if you do not know.] = (text); [What was your arrest or violation date ? Leave blank if you …] = (text); [What was your jail ID number ? Leave blank if you do not kno…] = (text); [Any additional Information that would be helpful in identify…] = (text); [checkbox vn_645] = checked: Yes | S17 |

---

## S12 — What type of petition should You file. Regardless of the cha…

- Afterpattern block id: `1571046` · type: `info` · Back button: yes
- Reached from: S08

**Body:**

```markdown
## **What type of petition should You file.**
## Regardless of the charge, if you have a case that ended without a conviction, you can file a petition for non convictions to expunge the record of those charges.  Also, remember that even if a conviction was conditionally discharged or probated, you still have a conviction.
## Click [Here ](https://expungeky.com/wp-content/uploads/2021/11/NON-CONVICTIONS-CHECKLIST.pdf)for checklist for non-convictions. Or you can use the "[Do You Qualify](https://john-potter.app.law/kentucky-expungement-eligibility-app)" app at [ExpungeKY.com](https://expungeky.com/).
## If the most serious conviction in your case is a misdemeanor or a lesser offense you can file a petition applicable to misdemeanors.  If your case was resolved in District Court your  conviction is for a misdemeanor or a lesser offense.  Some cases that are resolved in Circuit Court are amended from a felony to a misdemeanor.  You will also use this petition to expunge any lesser or dismissed charges in the same case.
## Click [Here](https://expungeky.com/wp-content/uploads/2020/08/MISDEMEANOR-CHECKLIST.pdf) for Checklist for misdemeanor convictions. Or you can use the "[Do You Qualify](https://john-potter.app.law/kentucky-expungement-eligibility-app)" app at [ExpungeKY.com](https://expungeky.com/).
## If the most serious charge is a felony you will use the petition applicable to felonies.  You will also use this petition to expunge any lesser or dismissed charges in the same case.  To be a felony your case had to end in Circuit Court.
## Click [Here](https://expungeky.com/wp-content/uploads/2023/08/FELONY-CHECKLIST.pdf) for checklist for a felony. Or you can use the "[Do You Qualify](https://john-potter.app.law/kentucky-expungement-eligibility-app)"  app at [ExpungeKY.com](https://expungeky.com/).
```

**Field 1** — type `acknowledgement` · variable `___ivn_590` (variable 36 is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S18 |

---

## S13 — Charges and Convictions Now list the charges and convictions…

- Afterpattern block id: `1571051` · type: `question` · Back button: yes
- Reached from: S09

**Body:**

```markdown
**Charges and Convictions**


Now list the charges and convictions in your case. If the name is too long, abbreviate as best you can. If a charge has been dismissed or amended, list the charge and put the disposition in parentheses. For example,  Robbery 2nd (Dismissed) or Robbery 2nd (amended)
```

**Field 1** — type `text` · variable `___ivn_506` (F_Charge_1)

```markdown
What is the first charge
```
- min/max: None / 50.0

**Field 2** — type `text` · variable `___ivn_507` (F_Charge_2)

```markdown
List additional convictions or charges, if any, in this case.  List misdemeanors and violations as well as other felonies.  List dismissed charges as well as convictions.  Again, if the charge did not end in a conviction or was amended, put the disposition in parentheses after the charge. For example: "Theft by deception (Amended)."  Leave blanks when there are no more convictions or charges.
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_508` (F_Charge_3)

```markdown
List other Charges, if any
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_509` (F_Charge_4)

```markdown
List additional Charges, if any
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_510` (F_Charge_5)

```markdown
List additional Charges, if any.
```
- min/max: None / 50.0

**Field 6** — type `text` · variable `___ivn_511` (F_Charge_6)

```markdown
List additional Charges, if any
```
- min/max: None / 50.0

**Field 7** — type `area` · variable `___ivn_512` (F_Victims)

```markdown
List the names and addresse of all victims of the crimes listed above (if known):
```
- min/max: None / 150.0

**Field 8** — type `checkboxes` · variable `___ivn_622` (F_Petition_Progress_Charges) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes.` | If you would like to see your petition, click this box. |

- Default: `{"Yes.": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What is the first charge] = (text); [List additional convictions or charges, if any, in this case…] = (text); [List other Charges, if any] = (text); [List additional Charges, if any] = (text); [List additional Charges, if any.] = (text); [List additional Charges, if any] = (text); [List the names and addresse of all victims of the crimes lis…] = (text); [checkbox vn_622] = unchecked | S19 |
| [What is the first charge] = (text); [List additional convictions or charges, if any, in this case…] = (text); [List other Charges, if any] = (text); [List additional Charges, if any] = (text); [List additional Charges, if any.] = (text); [List additional Charges, if any] = (text); [List the names and addresse of all victims of the crimes lis…] = (text); [checkbox vn_622] = checked: Yes. | S20 |

---

## S14 — Charges Now list the charges in the case. If the name is too…

- Afterpattern block id: `1571100` · type: `question` · Back button: yes
- Reached from: S10, S15

**Body:**

```markdown
**Charges**


Now list the charges  in the case. If the name is too long, abreviate as best you can.
```

**Field 1** — type `text` · variable `___ivn_521` (NC_Charge_1)

```markdown
What was the first charge?
```
- min/max: None / 50.0

**Field 2** — type `text` · variable `___ivn_522` (NC_Charge_2)

```markdown
If there was more than one charge, list the others below.
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_523` (NC_Charge_3)

```markdown
Additional charges, if any.
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_524` (NC_Charge_4)

```markdown
Additional charges, if any.
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_525` (NC_Charge_5)

```markdown
Additional charges, if any.
```

**Field 6** — type `text` · variable `___ivn_526` (NC_Charge_6)

```markdown
Additional charges, if any.
```
- min/max: None / 50.0

**Field 7** — type `checkboxes` · variable `___ivn_666` (NC_Progress_Charges) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you want to see how your petition is progressing click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What was the first charge?] = (text); [If there was more than one charge, list the others below.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [checkbox vn_666] = unchecked | S21 |
| [What was the first charge?] = (text); [If there was more than one charge, list the others below.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [Additional charges, if any.] = (text); [checkbox vn_666] = checked: Yes | S22 |

---

## S15 — This is what your petition looks like so far.

- Afterpattern block id: `1571099` · type: `info` · Back button: yes
- Reached from: S10

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_665` (variable 23 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Non_Conviction_Petition** (Afterpattern template id 30939, global id 8); download file name pattern: `Non-Conviction-Petition`
  - Sample output (filled with test answers): [block1571106__Non_Conviction_Petition.pdf](generated-samples/block1571106__Non_Conviction_Petition.pdf) · extracted text: [block1571106__Non_Conviction_Petition.pdf.txt](generated-samples/block1571106__Non_Conviction_Petition.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S14 |

---

## S16 — Charges and convictions Now list the charges and convictions…

- Afterpattern block id: `1571079` · type: `question` · Back button: yes
- Reached from: S11, S17

**Body:**

```markdown
**Charges and convictions**


Now list the charges and convictions in the case. If the name is too long, abbreviate as best you can. If a charge has been dismissed or amended, list the charge and put the disposition in parentheses. For example,  Assault 4th (Dismissed) or Theft U/300 (Amended)
```

**Field 1** — type `text` · variable `___ivn_514` (M_Charge_1)

```markdown
What was the first charge.
```
- min/max: None / 50.0

**Field 2** — type `text` · variable `___ivn_515` (M_Charge_2)

```markdown
List additional convictions or charges, if any, in this case.  List misdemeanors as well as other felonies.  List dismissed charges as well as convictions.  Again, if the charge did not end in a conviction or was amended, put the disposition in parentheses after the charge.  Leave blanks when there are no more convictions or charges.
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_516` (M_Charge_3)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_517` (M_Charge_4)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_518` (M_Charge_5)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 6** — type `text` · variable `___ivn_519` (M_Charge_6)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 7** — type `checkboxes` · variable `___ivn_649` (M_Progress_Petiton_Charges)

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you would like to see your petiton, click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What was the first charge.] = (text); [List additional convictions or charges, if any, in this case…] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [checkbox vn_649] = unchecked | S23 |
| [What was the first charge.] = (text); [List additional convictions or charges, if any, in this case…] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [checkbox vn_649] = checked: Yes | S24 |

---

## S17 — This is your petition looks file so far.

- Afterpattern block id: `1571078` · type: `info` · Back button: yes
- Reached from: S11

**Body:**

```markdown
This is your petition looks file so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_648` (variable 45 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template ** Misdemeanor  Conviction** (Afterpattern template id 30938, global id 2); download file name pattern: `Misdemeanor-Conviction-Petition`
  - Sample output (filled with test answers): [block1571094___Misdemeanor__Conviction.pdf](generated-samples/block1571094___Misdemeanor__Conviction.pdf) · extracted text: [block1571094___Misdemeanor__Conviction.pdf.txt](generated-samples/block1571094___Misdemeanor__Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S16 |

---

## S18 — How do I file my petition? What if my convictions are in dif…

- Afterpattern block id: `1571047` · type: `info` · Back button: yes
- Reached from: S12

**Body:**

```markdown
# **How do I file my petition?**
## **What if my convictions are in different cases.**
## Each case requires its own petition.
## **What if I have several different types of charges or convictions in the same case?**
## It is not uncommon for one case to involve a felony, a misdemeanor and a dismissed charge.  They are all handled in the  petition suitable for the most serious conviction.  A felony petition can include misdemeanors and non-convictions.  A misdemeanor petition can include non-convictions.
## **Where do I file my petition?**
## The petition, whether in a case in District or Circuit court, must be filed with the Circuit Court Clerk for the County in which the court is located.
## For a  listing of Circuit Court Clerks together with their locations, hours, phone numbers, etc. click [Here](https://kycourts.gov/Courts/County-Information/Pages/default.aspx).
## Circuit Court Clerks are knowledgeable and can be very helpful. For example the Jefferson County Circuit Clerk has a separate office dedicated to expungements (ph: 502-595-3071) (for webpage click [Here](https://www.jeffersonkycourtclerk.com/53-2/).).
## **Does my petition have to be signed in front of the clerk?**
## No.  However, the petition does have to be notarized.
## **How much does it cost?**
## As noted, the certification from the Kentucky State Police costs $40.  However, one certification can be copied and used in multiple cases.
## A felony expungement requires a $50 filing fee, and there is an additional $250 fee due if the judge decides expungement is warranted.  This additional fee may be paid in installments stretched over 18 months.
## A misdemeanor expungement requires a $100 filing fee.
## The expungement of records without a conviction does not require a KSP certification or a filing fee.
## **Is there some way to avoid or reduce these fees?**
## There is no way to avoid the $40 Kentucky State Police certification fee.  However, certain charitable organizations have programs that help with that fee.  For example, in Louisville both Goodwill and the Urban League have expungement clinics.
## The filing fee and the felony fee may be waived by the court.  The outcome depends on your income and the judge.  To seek this relief you should file a Motion to Proceed In Forma Pauperis ("IFP") with your petition.  To see an IFP click [Here](https://expungeky.com/wp-content/uploads/2020/11/AOC-026-Rev-10-18-In-Forma-PauperisRE.pdf).
## Near the end of this program you will be asked if you want an IFP, and if you do, one will be printed for you.
## If you seek to have the expungement fee waived, but the judge denies your request, you can pay the fee and proceed.
```

**Field 1** — type `acknowledgement` · variable `___ivn_594` (variable 39 is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S07 |

---

## S19 — Lower Court Most cases with a felony conviction start in Dis…

- Afterpattern block id: `1571053` · type: `question` · Back button: yes
- Reached from: S13, S20

**Body:**

```markdown
**Lower Court**


Most cases with a felony conviction start in District Court and are "referred" to a Grand Jury where there is an indictment, which moves the case to Circuit Court.


A minority of cases with Felony convictions originate with the Grand Jury and there is no District Court Proceeding.


If your case had proceedings in District court you want to also expunge this record.
```

**Field 1** — type `radio` · variable `___ivn_44` (F_Lower_Court) · **required**

```markdown
Were there lower court proceedings connected with your felony conviction?  The lower court number of a felony case takes the form of 00-F-0123.  You can also match it up by the dates and charges shown on the Circuit Court AOC listing or the KSP certification.
```

| stored value | choice label (verbatim) |
|---|---|
| `F Lower Court Yes` | Yes |
| `F Lower Court NO` | No |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Were there lower court proceedings connected with your felon…] = "F Lower Court Yes" | S25 |
| [Were there lower court proceedings connected with your felon…] = "F Lower Court NO" | S26 |

---

## S20 — This is what your petition looks like so far.

- Afterpattern block id: `1571052` · type: `info` · Back button: yes
- Reached from: S13

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_625` (variable 5 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18); download file name pattern: `Felony Conviction petition (6-23)`
  - Sample output (filled with test answers): [block1571072__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571072__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S19 |

---

## S21 — Other Court If your case was in another court that court sho…

- Afterpattern block id: `1571102` · type: `question` · Back button: yes
- Reached from: S14, S22

**Body:**

```markdown
**Other Court**


If your case was in another court that court should be be listed so that the charges there can also be expunged.
```

**Field 1** — type `checkboxes` · variable `___ivn_e99c07d2e8c44e16ba8128c1f0299462` (NC_In_other_Court?) · **required**

```markdown
Click below if your case ever in another court?
```

| stored value | choice label (verbatim) |
|---|---|
| `yes` | Yes, my case was in another court. |

- Default: `{"yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [checkbox 299462] = unchecked | S27 |
| [checkbox 299462] = checked: yes | S28 |

---

## S22 — This what your petition looks like so far.

- Afterpattern block id: `1571101` · type: `info` · Back button: yes
- Reached from: S14

**Body:**

```markdown
This what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_669` (variable 50 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Non_Conviction_Petition** (Afterpattern template id 30939, global id 8); download file name pattern: `Non-Conviction-Petition`
  - Sample output (filled with test answers): [block1571106__Non_Conviction_Petition.pdf](generated-samples/block1571106__Non_Conviction_Petition.pdf) · extracted text: [block1571106__Non_Conviction_Petition.pdf.txt](generated-samples/block1571106__Non_Conviction_Petition.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S21 |

---

## S23 — Another Court If your case was in another court that court s…

- Afterpattern block id: `1571081` · type: `question` · Back button: yes
- Reached from: S16, S24

**Body:**

```markdown
**Another Court**


If your case was in another court that court should be be listed so that the charges there can also be expunged.
```

**Field 1** — type `yesnoradio` · variable `___ivn_03fc832455924db4934045bd6360546c` (M_Was_in_Other Court is true) · **required**

```markdown
Was your case ever in another court?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your case ever in another court?] = Yes | S29 |
| [Was your case ever in another court?] = No | S30 |

---

## S24 — This is what your petition looks like so far.

- Afterpattern block id: `1571080` · type: `info` · Back button: yes
- Reached from: S16

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_652` (variable 46 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template ** Misdemeanor  Conviction** (Afterpattern template id 30938, global id 2); download file name pattern: `Misdemeanor-Conviction-Petition`
  - Sample output (filled with test answers): [block1571094___Misdemeanor__Conviction.pdf](generated-samples/block1571094___Misdemeanor__Conviction.pdf) · extracted text: [block1571094___Misdemeanor__Conviction.pdf.txt](generated-samples/block1571094___Misdemeanor__Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S23 |

---

## S25 — Answer the following questions regarding the lower court pro…

- Afterpattern block id: `1571056` · type: `question` · Back button: yes
- Reached from: S19

**Body:**

```markdown
Answer the following questions regarding the lower court proceeding:
```

**Field 1** — type `text` · variable `___ivn_48` (F_Lower_Ct_Case_No)

```markdown
What was the case Number
```
- min/max: None / 50.0

**Field 2** — type `text` · variable `___ivn_49` (F_Lower_CT_Charge_1)

```markdown
List all charges in the District Court. Leave blanks after you have listed all charges.  If any were dismissed or merged in District court put that in parentheses - for example, "Theft By Unlawful Taking over $500 (Dismissed)".
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_50` (F_Lower_CT_Charge_2)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_51` (F_Lower_CT_Charge_3)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_52` (F_Lower_CT_Charge_4)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 6** — type `text` · variable `___ivn_53` (F_Lower_CT_Charge_5)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 7** — type `text` · variable `___ivn_54` (F_Lower_CT_Charge_6)

```markdown
Other Charges, if any.
```
- min/max: None / 50.0

**Field 8** — type `checkboxes` · variable `___ivn_626` (F_Progress_LowerCt__Charges) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you would like to see what your petition looks like so far, click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What was the case Number] = (text); [List all charges in the District Court. Leave blanks after y…] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [checkbox vn_626] = unchecked | S26 |
| [What was the case Number] = (text); [List all charges in the District Court. Leave blanks after y…] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [Other Charges, if any.] = (text); [checkbox vn_626] = checked: Yes | S31 |

---

## S26 — One way your conviction could be eligible for expungement is…

- Afterpattern block id: `1571058` · type: `question` · Back button: yes
- Reached from: S19, S25, S31

**Body:**

```markdown
One way your conviction could be eligible for expungement is if you have received a pardon.
```

**Field 1** — type `yesnoradio` · variable `___ivn_6b93e2174bce45228f9318483dc47f7d` (F_Pardon is true) · **required**

```markdown
Have you received a pardon from the Governor?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have you received a pardon from the Governor?] = Yes | S32 |
| [Have you received a pardon from the Governor?] = No | S33 |

---

## S27 — You have stated your case ended without a conviction.

- Afterpattern block id: `1571107` · type: `question` · Back button: yes
- Reached from: S21, S28, S38

**Body:**

```markdown
You have stated your case ended without a conviction.
```

**Field 1** — type `radio` · variable `___ivn_261` (NC_Type_of_Resolution) · **required**

```markdown
Exactly how did your case end?
```

| stored value | choice label (verbatim) |
|---|---|
| `Acquittal` | There was an acquital. There was a trial before a judge or jury and the verdict was not guilty. |
| `DWP` | The charge was dismissed with prejudice, meaning the prosecutor may not revive the case |
| `DWOP` | The charge was dismissed without prejudice, meaning the prosecutor may continue the case at a later time. |
| `Ref_GJ` | The charges were filed in District Court and referred to the Grand Jury and there has been no further action either by indictment or information. |
| `NC_Deferred` | The prosecution of your case was deferred. |

**Field 2** — type `note` · variable `___ivn_436`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Non-Conviction_Type_Case) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Exactly how did your case end?] = "Acquittal" | S34 |
| [Exactly how did your case end?] = "DWP" | S35 |
| [Exactly how did your case end?] = "DWOP" | S35 |
| [Exactly how did your case end?] = "Ref_GJ" | S36 |
| [Exactly how did your case end?] = "NC_Deferred" | S37 |

---

## S28 — Information about other case Answer these questions about yo…

- Afterpattern block id: `1571103` · type: `question` · Back button: yes
- Reached from: S21

**Body:**

```markdown
**Information about other case**


Answer these questions about your case in the other court. This information will be listed in an addentdum that you should attach to your petition.
```

**Field 1** — type `text` · variable `___ivn_f4799555b27345bab116f370d633f583` (NC_other_Ct_Case_No)

```markdown
What was the case number
```
- min/max: None / 20.0

**Field 2** — type `text` · variable `___ivn_1d5b6d05b44740bb837be4cef48f6491` (NC_Other_Chg_1)

```markdown
What was your first charge.
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_cec33f8f3cb149c4a9f2501bcd7a5c45` (NC_Other_Chg_2)

```markdown
List any additional charges. Leave blank when you have no more charges.
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_01f2aded016f46e18f229ce85b85b8b3` (NC_Other_Chg_3)

```markdown
List any additional charges. Leave blank when you have no more charges.
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_a6a45f1cff7f46368ec98a4837378b7b` (NC_Other_Chg_4)

```markdown
List any additional charges. Leave blank when you have no more charges.
```
- min/max: None / 50.0

**Field 6** — type `text` · variable `___ivn_25b47dcf5a454101adf6e2df0b223b87` (NC_Other_Chg_5)

```markdown
List any additional charges. Leave blank when you have no more charges.
```
- min/max: None / 50.0

**Field 7** — type `text` · variable `___ivn_7adeeddbc8534344adddf1da3b83bbb8` (NC_Other_Chg_6)

```markdown
List any additional charges. Leave blank when you have no more charges.
```
- min/max: None / 50.0

**Field 8** — type `checkboxes` · variable `___ivn_44b6b605596c4bd085d0c43044d364ec` (NC_Other_Chg_See_Pet) · **required**

```markdown
If you would like to see your petition click below.
```

| stored value | choice label (verbatim) |
|---|---|
| `yes` | Yes, I would like to see my petition. |

- Default: `{"yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What was the case number] = (text); [What was your first charge.] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [checkbox d364ec] = unchecked | S27 |
| [What was the case number] = (text); [What was your first charge.] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [List any additional charges. Leave blank when you have no mo…] = (text); [checkbox d364ec] = checked: yes | S38 |

---

## S29 — Particulars of Case in the other Court Since your case was i…

- Afterpattern block id: `1571082` · type: `question` · Back button: yes
- Reached from: S23

**Body:**

```markdown
**Particulars of Case in the other Court**


Since your case was in another court you should list the information on that proceeding so that it can also be expunged.


Also, since the form does not have a separate space for this information it will be contained on an addendum that you should attach to the petition.
```

**Field 1** — type `text` · variable `___ivn_006448ae648a46bdbc5f773d7cdaea7f` (M_Other_Ct_No)

```markdown
What was the case number in that court?
```
- min/max: None / 50.0

**Field 2** — type `text` · variable `___ivn_c911ee02232d47759a98590e30994495` (M_Other_Ct_Chg_1)

```markdown
What was the first charge?
```
- min/max: None / 50.0

**Field 3** — type `text` · variable `___ivn_3272eae1d952489caf2eabf8c9008992` (M_Other_Ct_Chg_2)

```markdown
List additional charges, if any.
```
- min/max: None / 50.0

**Field 4** — type `text` · variable `___ivn_83782672a3354be78ffa464078640b24` (M_Other_Ct_Chg_3)

```markdown
List additional charges, if any.
```
- min/max: None / 50.0

**Field 5** — type `text` · variable `___ivn_f01d63376f934432993741d460d1926f` (M_Other_Ct_Chg_4)

```markdown
List additional charges, if any.
```
- min/max: None / 50.0

**Field 6** — type `text` · variable `___ivn_10096f8cd4a04163a6ae9026e79a895f` (M_Other_Ct_Chg_5)

```markdown
List additional charges, if any.
```
- min/max: None / 50.0

**Field 7** — type `text` · variable `___ivn_3cff06ec0ef54b43a1fc8675055f96de` (M_Other_Ct_Chg_6)

```markdown
List additional charges, if any.
```
- min/max: None / 50.0

**Field 8** — type `checkboxes` · variable `___ivn_3fa97b591b7b4c78adb46a9279a653b8` (M_Other_Ct_Progress)

| stored value | choice label (verbatim) |
|---|---|
| `yes` | If you would like to see your petiton, click this box. |

- Default: `{"yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [What was the case number in that court?] = (text); [What was the first charge?] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [checkbox a653b8] = unchecked | S30 |
| [What was the case number in that court?] = (text); [What was the first charge?] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [List additional charges, if any.] = (text); [checkbox a653b8] = checked: yes | S39 |

---

## S30 — Most convictions end with a punishment, probation, or both. …

- Afterpattern block id: `1571086` · type: `question` · Back button: yes
- Reached from: S23, S29, S39

**Body:**

```markdown
Most convictions end with a punishment, probation, or both. Some end with the sentence being "conditionally discharged."  Often abbreviated "CD." It is in effect probation but it is unsupervised. You are asked if your sentence was conditionally discharged soley so this information can be put on the form. In all other respects you will be treated as if you were probated.
```

**Field 1** — type `yesnoradio` · variable `___ivn_0da54d407f154b7b8f11e81688419267` (M_CD'd_? is true) · **required**

```markdown
Was your sentence conidtionally discharged?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your sentence conidtionally discharged?] = Yes | S40 |
| [Was your sentence conidtionally discharged?] = No | S40 |

---

## S31 — This is what your petition looks like so far.

- Afterpattern block id: `1571057` · type: `info` · Back button: yes
- Reached from: S25

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_629` (variable 7 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18); download file name pattern: `Felony Conviction Petition(6-23)`
  - Sample output (filled with test answers): [block1571072__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571072__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S26 |

---

## S32 — Agencies List all agencies that that might have a record of …

- Afterpattern block id: `1571066` · type: `question` · Back button: yes
- Reached from: S26, S43, S54, S65, S72

**Body:**

```markdown
**Agencies**


List all agencies that that might have a record of your arrest, your court proceeding or your sentence. You want all these agencies to get a copy of your expungement order.

Remember records may be held at multiple agencies.


The form says to list  agencies with their address.  However, the clerk may take abbreviations of well know state or local agencies. If you're in doubt ask the clerk when you file. If you still do not have enought space use an attached sheet.


All cases should include the Administrative Office of the Courts (AOC), the Kentucky State Police (KSP). Also consider the sheriff for the county in which the charge arose, any Jail in that County (or adjoining county, if used), any municipal police force in the county, Kentucky  Dept of Corrections, any penitentiary or jail in which you served time, Department of Probation and Parole, any agency in any other county that had contact with your case (if for example, you were arrested on a bench warrant in another county). You may consider contacting the Circuit Court Clerk of the appropriate county for assistance. Click [Here](https://kycourts.gov/courts/clerks/pages/default.aspx) for a list of clerks and select the county you want.


If you look at the “RAP” sheet portion of your KSP certification (the middle section) it may list police agencies connected with your case.


For example, appropriate Agencies in Jefferson County might include AOC, KSP, LMPD [Louisville metropolitan Police Department], LMDC [Louisville Metropolitan Department of Corrections],  and JCSD [Jefferson County Sheriff’s Department]. Other counties will have different agencies.
```

**Field 1** — type `area` · variable `___ivn_187` (F_Agencies)

```markdown
Agencies
```
- min/max: None / 600.0

**Field 2** — type `note` · variable `___ivn_5570f269dc4f484597840af7c870e19e`
- **Show if:** `___ivn_4b31c9195fd84cb8919ad38d0c7768a1` (F_Agencies_O overflow is true) is truthy

```markdown
**NOTICE**: The form may not easily handle more than 300 characters. You have entered over 300 characters. You can, as you prefer, shorten your answer or keep typing. If you keep typing your list of agencies it can have up to 600 characters, and your list will appear in  an addendum which you can attach to your petition.
```

**Field 3** — type `note` · variable `___ivn_426`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Felony_Agencies) and let me hear from you while it's fresh in your mind. Thanks.
```

**Field 4** — type `checkboxes` · variable `___ivn_634` (F_Progress_Agencies)

| stored value | choice label (verbatim) |
|---|---|
| `Yes.` | If you would like to see what your petition looks like so far, click this box. |

- Default: `{"Yes.": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Agencies] = (text); [checkbox vn_634] = unchecked | S41 |
| [Agencies] = (text); [checkbox vn_634] = checked: Yes. | S42 |

---

## S33 — Certain Felony convictions are specificlly listed and can be…

- Afterpattern block id: `1571059` · type: `question` · Back button: yes
- Reached from: S26

**Body:**

```markdown
Certain Felony convictions are specificlly listed and can be expunged with less paperwork. To see a list of these felonies click [HERE.](https://expungeky.com/wp-content/uploads/2023/08/Listed-eligible-felonies.pdf)
```

**Field 1** — type `yesnoradio` · variable `___ivn_915b42cf0a2c450d966b936d8beb6028` (F_On_List is true) · **required**

```markdown
Are all of your felony convictions on this list?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are all of your felony convictions on this list?] = Yes | S43 |
| [Are all of your felony convictions on this list?] = No | S44 |

---

## S34 — When were you acquitted? You have indicated that you were ac…

- Afterpattern block id: `1571108` · type: `question` · Back button: yes
- Reached from: S27

**Body:**

```markdown
**When were you acquitted?**


You have indicated that you were acquitted.


The law changed on July 15, 2020 to provide that thereafter certain acquittals  would be expunged automatically.
```

**Field 1** — type `radio` · variable `___ivn_550` (NC_A_After_7_14?) · **required**

```markdown
Was your acquittal after July 14, 2020?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, my acquittal was after July 14, 2020. |
| `No` | No, My acquittal was on or before July 14, 2020. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your acquittal after July 14, 2020?] = "Yes" | S45 |
| [Was your acquittal after July 14, 2020?] = "No" | S46 |

---

## S35 — Dismissed Case-Plea deal You have stated that your case was …

- Afterpattern block id: `1571112` · type: `question` · Back button: yes
- Reached from: S27

**Body:**

```markdown
**Dismissed Case-Plea deal**


You have stated that your case was dismissed..
```

**Field 1** — type `radio` · variable `___ivn_464` (NC_DM_Plea_Deal?) · **required**

```markdown
Was that case dismissed in return for you pleading guilty to another charge?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, it was part of a plea deal. |
| `No.` | No, it was not part of a plea deal. |

**Field 2** — type `note` · variable `___ivn_468`
- **Show if:** (`___ivn_464` (NC_DM_Plea_Deal?) == "Yes") is truthy

```markdown
You cannot expunge this charge until the other charge is eligible to be expunged.
```

**Field 3** — type `note` · variable `___ivn_469`

```markdown
If you want to make a suggestion or report a glitch click [HERE ](mailto:expungeky@gmail.com?subject=FeedbackNCDWOP_F_Plea)and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was that case dismissed in return for you pleading guilty to…] = "Yes" | S47 |
| [Was that case dismissed in return for you pleading guilty to…] = "No." | S48 (when earlier answers: NC_Type_of_Resolution="DWP"); S49 (when earlier answers: NC_Type_of_Resolution="DWOP") |

---

## S36 — Grand jury six months ago You have stated that your case was…

- Afterpattern block id: `1571120` · type: `question` · Back button: yes
- Reached from: S27

**Body:**

```markdown
**Grand jury six months ago**


You have stated that your case was referred to the grand jury and there has been no action (either an indictment or an information).


Please note that you are  not automatically entitled to an expungement. The prosecution could have as much as 180 days to go forward with the prosecution.
```

**Field 1** — type `yesnoradio` · variable `___ivn_292` (NC_GJ_6_Mo_Ago? is true) · **required**

```markdown
Was your case referred to the Grand Jury more than 6 months ago?
```

**Field 2** — type `note` · variable `___ivn_313`
- **Show if:** (NOT `___ivn_292` (NC_GJ_6_Mo_Ago? is true)) is truthy

```markdown
You must wait until the 6 months have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your case referred to the Grand Jury more than 6 months …] = Yes | S46 |
| [Was your case referred to the Grand Jury more than 6 months …] = No | S47 |

---

## S37 — Deferred Prosecution You have indicated that prosecution in …

- Afterpattern block id: `1571127` · type: `info` · Back button: yes
- Reached from: S27

**Body:**

```markdown
**Deferred Prosecution**


You have indicated that prosecution in your case was deferred. This is a good thing.


When  prosecution is deferred,  the prosecutor withholds actually entering the conviction in the court record on  the condition that the defendant perform certain acts, which can vary from  remaining on good behavior, to paying restitution, to sucessfully completing substance abuse treatment.  Upon the defendant's sucessfully completing the requirements the prosecution or the court should dismiss the case.  This does not always happen.


Unless you or the court have followed through and gotten your case dismissed, obtaining an expungment is usually a two-step process, getting the case dismissed and then filing for an expungement. While not complicated, this two-part process  is beyound the scope of this app.


If your case has been dismissed  as the result of a deferred prosecution, you may use this app, treating the case as you would any other dismissal.
```

**Field 1** — type `acknowledgement` · variable `___ivn_bd64dd2caa514d58b5b175425be634a6` (variable 30 is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S47 |

---

## S38 — This is what your petition looks like so far.

- Afterpattern block id: `1571106` · type: `info` · Back button: yes
- Reached from: S28

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_863b822cc48947b7b0df84fdcf638100` (variable 55 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Addendum -Lower CT-Non_Conviction** (Afterpattern template id 30931, global id 12); download file name pattern: `Addendum-Lower-Ct`
  - Sample output (filled with test answers): [block1571106__Addendum_-Lower_CT-Non_Conviction.pdf](generated-samples/block1571106__Addendum_-Lower_CT-Non_Conviction.pdf) · extracted text: [block1571106__Addendum_-Lower_CT-Non_Conviction.pdf.txt](generated-samples/block1571106__Addendum_-Lower_CT-Non_Conviction.pdf.txt)
- `pdf` template **Non_Conviction_Petition** (Afterpattern template id 30939, global id 8); download file name pattern: `Non-Conviction-Petition`
  - Sample output (filled with test answers): [block1571106__Non_Conviction_Petition.pdf](generated-samples/block1571106__Non_Conviction_Petition.pdf) · extracted text: [block1571106__Non_Conviction_Petition.pdf.txt](generated-samples/block1571106__Non_Conviction_Petition.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S27 |

---

## S39 — This is what your petition looks like so far.

- Afterpattern block id: `1571085` · type: `info` · Back button: yes
- Reached from: S29

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_495e78b6affc4c6dacd13da7c8e8df25` (variable 54 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Addendum-Lower court-Misdemeaor-Conviction** (Afterpattern template id 30933, global id 11); download file name pattern: `Addendum-Lower-Court` — only if `___ivn_03fc832455924db4934045bd6360546c` (M_Was_in_Other Court is true) is truthy
  - Sample output (filled with test answers): [block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf](generated-samples/block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf) · extracted text: [block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt](generated-samples/block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt)
- `pdf` template ** Misdemeanor  Conviction** (Afterpattern template id 30938, global id 2); download file name pattern: `Misdemeanor-Conviction-Petition`
  - Sample output (filled with test answers): [block1571094___Misdemeanor__Conviction.pdf](generated-samples/block1571094___Misdemeanor__Conviction.pdf) · extracted text: [block1571094___Misdemeanor__Conviction.pdf.txt](generated-samples/block1571094___Misdemeanor__Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S30 |

---

## S40 — There is a procedure "called void and seal" that is very sim…

- Afterpattern block id: `1571089` · type: `question` · Back button: yes
- Reached from: S30

**Body:**

```markdown
There is a procedure "called void and seal" that is  very similar to expungement, but it only relates to possession of certain drug charges. Cases that have been voided and sealed do not appear on the KSP Certification. It is very unlikely that this conviction has been voided and sealed.
```

**Field 1** — type `yesnoradio` · variable `___ivn_84e8094d2a09472282cfddb78b704341` (M_Void&Sael is true) · **required**

```markdown
Was you conviction voided and sealed?
```

**Field 2** — type `radio` · variable `___ivn_1254603fb4094071bf8bba6f3cb1d710` (M_V&S_Statute) · **required**
- **Show if:** `___ivn_84e8094d2a09472282cfddb78b704341` (M_Void&Sael is true) is truthy

```markdown
What statute was used to Void and Seal you conviction?
```

| stored value | choice label (verbatim) |
|---|---|
| `275` | KRS 218A.275(8) |
| `276` | KRS 218A.276(8) |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was you conviction voided and sealed?] = Yes; [What statute was used to Void and Seal you conviction?] = "275" | S50 |
| [Was you conviction voided and sealed?] = Yes; [What statute was used to Void and Seal you conviction?] = "276" | S50 |
| [Was you conviction voided and sealed?] = No | S51 |

---

## S41 — Affirmations When you sign the petition you will be affirm c…

- Afterpattern block id: `1571071` · type: `question` · Back button: yes
- Reached from: S32, S42

**Body:**

```markdown
**Affirmations**


When you sign the petition you will be affirm certain facts. Specifically, you will affirm that all  the following are true.

1. The Defendant has not, in the five (5) years prior to the filing of this Application, been convicted of a felony or misdemeanor.
2. No proceeding concerning a felony or misdemeanor is pending or being instituted against the Defendant.
3. This Application is filed no sooner than five (5) years after completion of the Defendant’s sentence or successful completion of the Defendant’s probation or parole, whichever occurs later.




Just to make sure that there is no  misunderstanding,  each fact is set forth below in the form of  a question.


Also, the statute, and hence the form petition, talks in terms of sentence, probation, and parole. Some sentences are "conditionally discharged," that is,  they will be deemed fulfilled on a condition that must be satisfied within a certain length of time. Frequently the condition is restitution, go to treatment or good behavior. Since such a sentence is the functional equivalent of probation, it is included below in the question regarding how your sentence ended. However, the court should be notified of this difference (the app will add this information to the form), and it is possible that the court will require you to take further action.



Please answer the following questions.
```

**Field 1** — type `yesnoradio` · variable `___ivn_359` (F_Cond_Disc is true)

```markdown
Was your sentence "conditionally discharged"?
```

**Field 2** — type `yesnoradio` · variable `___ivn_243` (F_Conv_last_5 is true)

```markdown
Have you been convicted of a felony or a misdemeanor in the past five years? Violations don't count.
```

**Field 3** — type `note` · variable `___ivn_246`
- **Show if:** `___ivn_243` (F_Conv_last_5 is true) is truthy

```markdown
You are **not** eligible to expunge a felony or a misdemeanor conviction. However you may be eligible to expunge charges that did not end with a conviction, and of course, you may be eligible after you have gone 5 years without a felony or misdemeanor conviction.
```

**Field 4** — type `yesnoradio` · variable `___ivn_244` (F_Pend_Chg is true)

```markdown
Do you have any pending felony or misdemeanor charges?
```

**Field 5** — type `note` · variable `___ivn_247`
- **Show if:** `___ivn_244` (F_Pend_Chg is true) is truthy

```markdown
You are  **not** eligible for an expungement. You must wait until your charges are resolved.
```

**Field 6** — type `yesnoradio` · variable `___ivn_245` (F_Finish_5_ago is true)

```markdown
Did  you complete your sentence,  successfully complete  your probation or parole or sucessfully discharge your conditionally discharged sentence (whichever occurs later), more than 5 years ago?
```

**Field 7** — type `note` · variable `___ivn_248`
- **Show if:** (NOT `___ivn_245` (F_Finish_5_ago is true)) is truthy

```markdown
Your are **not** eligibe for an expungement. You must wait until the 5 years are up
```

**Field 8** — type `note` · variable `___ivn_427`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Felony_Affirmations) and let me hear from you while it's fresh in your mind. Thanks.
```

**Field 9** — type `checkboxes` · variable `___ivn_638` (F_Progess_Questions)

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you would like to see what your petition looks like so far, click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S53 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = Yes; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = unchecked | S53 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = Yes; [checkbox vn_638] = checked: Yes | S52 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = unchecked | S47 |
| [Was your sentence "conditionally discharged"?] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Do you have any pending felony or misdemeanor charges?] = No; [Did you complete your sentence, successfully complete your p…] = No; [checkbox vn_638] = checked: Yes | S52 |

---

## S42 — This is what your petition looks like so far.

- Afterpattern block id: `1571070` · type: `info` · Back button: yes
- Reached from: S32

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_637` (variable 34 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18); download file name pattern: `Felony Conviction petition (6-23)`
  - Sample output (filled with test answers): [block1571072__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571072__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S41 |

---

## S43 — In July 2023 it became much easier to expunge multiple felon…

- Afterpattern block id: `1571060` · type: `question` · Back button: yes
- Reached from: S33

**Body:**

```markdown
In July 2023  it became much easier to expunge multiple felonies.
```

**Field 1** — type `yesnoradio` · variable `___ivn_f7fcab5351fb47c2afed1d1f06631d55` (F_Multiple_List_Felonies is true) · **required**

```markdown
Do you want to expunge more than one felony conviction  in this case?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you want to expunge more than one felony conviction in th…] = Yes | S54 |
| [Do you want to expunge more than one felony conviction in th…] = No | S32 |

---

## S44 — If you don't have a pardon this form can only be used to exp…

- Afterpattern block id: `1571062` · type: `question` · Back button: yes
- Reached from: S33

**Body:**

```markdown
If you don't have a pardon this form can only be used to expunge certain eligible class D felonies.


For example, if your conviction is for a class A, B or C felony it cannot be expunged.


If your most serious conviction is for a misdemeanor, lower crime or a case with no conviction, you cannot use this portion of the program to expunge its record. You must go back and select either "Case with a Misdemeanor or Less Serious  Conviction " or "Case with No Convictions."


If you are not sure what type conviction you have and  need to confirm what type of conviction you have, click [Here.](https://john-potter.app.law/find-out-what-your-charge-is)
```

**Field 1** — type `yesnoradio` · variable `___ivn_2f92a10573274b3487f1fb2626ff3dd6` (F_Class_D is true) · **required**

```markdown
Is your conviction a clas D felony?
```

**Field 2** — type `note` · variable `___ivn_811c10b3b4d945b2a73ea4a9e7d16c11`
- **Show if:** (NOT `___ivn_2f92a10573274b3487f1fb2626ff3dd6` (F_Class_D is true)) is truthy

```markdown
You are  not entitled to an exungement. Unless you have a pardon from the Governor your felony cannot be more seriuos than a class "D."
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Is your conviction a clas D felony?] = Yes | S55 |
| [Is your conviction a clas D felony?] = No | S47 |

---

## S45 — Acquittal After July 14, 2020-Stop You have stated that your…

- Afterpattern block id: `1571109` · type: `question` · Back button: yes
- Reached from: S34

**Body:**

```markdown
**Acquittal After July 14, 2020-Stop**


You have stated that your acquittal happened after July 14, 2020.


If your charge was a felony or a misdemeanor , and not a minor traffic offense, it should be expunged automatically 30 days after you were found not guilty. You may wish to check with the court.


Note:  You can click the "Continue Later" button in the upper right to receive a link that will allow you to resume this app from this point with your work preserved.


You can also finish this petition and decide later whether to file it.
```

**Field 1** — type `radio` · variable `___ivn_540` (NC_A_After_Stop?) · **required**

```markdown
Do you wish to stop this app and check to see if your case has been, or will be, expunged automatically?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I want to stop and see if my case has been dismissed  automatically. |
| `No` | No, I want to proceed with the petition. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you wish to stop this app and check to see if your case h…] = "Yes" | S47 |
| [Do you wish to stop this app and check to see if your case h…] = "No" | S56 |

---

## S46 — Agencies List all agencies that that might have a record of …

- Afterpattern block id: `1571122` · type: `question` · Back button: yes
- Reached from: S34, S36, S56, S61

**Body:**

```markdown
**Agencies**


List all agencies that that might have a record of your arrest, your court proceeding or your sentence. You want all these agencies to get a copy of your expungement order.

Remember records may be held at multiple agencies.


The form says to list  agencies with their address.  However, the clerk will take abbreviations of well know state agencies and names without addresses of many others locally known agencies. If you're in doubt ask the clerk when you file. If you still do not have enough space use an attached sheet.


All cases should include the Administrative Office of the Courts (AOC), the Kentucky State Police (KSP). Also consider the sheriff for the county in which the charge arose, any Jail in that County (or adjoining county, if used), any municipal police force in the county, Kentucky  Dept of Corrections, any penitentiary or jail in which you served time, Department of Probation and Parole, any agency in any other county that had contact with your case (if for example, you were arrested on a bench warrant in another county). You may consider contacting the Circuit Court Clerk of the appropriate county for assistance. Click [Here](https://kycourts.gov/courts/clerks/pages/default.aspx) for a list of clerks and select the county you want.


If you look at the “rap” sheet portion of your KSP certification it may list police agencies connected with your case.


For example, appropriate Agencies in Jefferson County might include AOC, KSP, LMPD [Louisville metropolitan Police Department], LMDC [Louisville Metropolitan Department of Corrections],  and JCSD [Jefferson County Sheriff’s Department]. Other counties will have different agencies.
```

**Field 1** — type `area` · variable `___ivn_170` (NC_Agencies)
- min/max: None / 600.0

**Field 2** — type `note` · variable `___ivn_bb57802729de4ec3b6a4571edceb1475`
- **Show if:** `___ivn_aa66626cbe8940e4bb24be3dc15133be` (NC_Overflow is true) is truthy

```markdown
**NOTICE**: The form may not easily handle more than 300 characters. You have entered over 300 charactes. You can, as you prefer, shorten your answer or keep typing. If you keep typing your list of agencies it can have up to 600 characters, and your list will appear in  an addendum which you can attach to your petition.
```

**Field 3** — type `note` · variable `___ivn_448`

```markdown
If you want to make a suggestion or report a glitch click [HERE ](mailto:expungeky@gmail.com?subject=FeedbackNC_Agencies)and let me hear from you while it's fresh in your mind. Thanks.
```

**Field 4** — type `checkboxes` · variable `___ivn_670` (NC_Progress_Agencies) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Click if you want to see what your petition looks like so far. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [(no label)] = (text); [checkbox vn_670] = unchecked | S57 |
| [(no label)] = (text); [checkbox vn_670] = checked: Yes | S58 |

---

## S47 — If you want to create another petition click "+add." If you …

- Afterpattern block id: `loop-review` · type: `loop_review` · Back button: no
- Reached from: S35, S36, S37, S41, S44, S45, S51, S52, S53, S55, S57, S60, S61, S62, S63, S70, S75

**Body:**

```markdown
If you want to create another petition click "+add."

If you do not want to create another document, click "Continue."


If you'd like to review and change a form you've completed, click "edit." You will be taken to the beginning of that portion of the app in which you entered information about the charge. As you go through, you will not have to reenter your earlier answers, but you can change them if you wish.
```

*Loop review screen (Afterpattern built-in): shows the list of items entered so far (numbered) with **Edit** / **Delete** for each, an **Add** button (starts the loop again for another item) and **Continue** (ends the loop).*

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue (end loop) | S59 |

---

## S48 — Before oa after July 15, 2020 You have stated that your case…

- Afterpattern block id: `1571113` · type: `question` · Back button: yes
- Reached from: S35

**Body:**

```markdown
**Before oa after July 15, 2020**


You have stated that your case was dismissed with prejudice. The law changed on July 15, 2020 to provide that in the future certain dismissals with prejudice  would be expunged automatically.
```

**Field 1** — type `radio` · variable `___ivn_532` (NC_DWP_AFTER_7_17) · **required**

```markdown
Was your Dismissal with prejudice after July 14, 2020?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, my dismissal with prejudice was after July 14, 2020 |
| `No` | No, my dismissal with prejudice was on or before July 14, 2020 |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your Dismissal with prejudice after July 14, 2020?] = "Yes" | S60 |
| [Was your Dismissal with prejudice after July 14, 2020?] = "No" | S61 |

---

## S49 — Felony or Misdemeanor You have stated that your case was dis…

- Afterpattern block id: `1571117` · type: `question` · Back button: yes
- Reached from: S35

**Body:**

```markdown
**Felony or Misdemeanor**


You have stated that your case was dismissed without prejudice.
```

**Field 1** — type `radio` · variable `___ivn_284` (NC_DWOP_F_or_M?) · **required**

```markdown
What type of case did you have?
```

| stored value | choice label (verbatim) |
|---|---|
| `Felony` | A felony |
| `Misdemeanor` | A misdemeanor or lesser charge |

**Next screen:**

| answer submitted | → next |
|---|---|
| [What type of case did you have?] = "Felony" | S62 |
| [What type of case did you have?] = "Misdemeanor" | S63 |

---

## S50 — List the Names of Victims, if any, and person with relevnt i…

- Afterpattern block id: `1571091` · type: `question` · Back button: yes
- Reached from: S40, S51

**Body:**

```markdown
List the Names of Victims, if any, and person with relevnt information.
```

**Field 1** — type `area` · variable `___ivn_158` (M_Victims)

```markdown
List name and addresses of any victims:
```
- min/max: None / 150.0

**Field 2** — type `area` · variable `___ivn_159` (M_Relevant_Information)

```markdown
List name and addresses of persons with relevant information:
```
- min/max: None / 150.0

**Field 3** — type `note` · variable `___ivn_432`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Misdemeanor_Add'l_Info) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [List name and addresses of any victims:] = (text); [List name and addresses of persons with relevant information…] = (text) | S64 |

---

## S51 — Did you you finish your sentence or probation or conditional…

- Afterpattern block id: `1571090` · type: `question` · Back button: yes
- Reached from: S40

**Field 1** — type `yesnoradio` · variable `___ivn_2f1a61ebbf144312b1fddd48772e8805` (M_Finis_Sent_5Yrs is true) · **required**

```markdown
Did you you finish your sentence or probation (or conditional discharge, if applicable) 5 years or more ago?
```

**Field 2** — type `note` · variable `___ivn_7052173bd7db4d5ab3661fab38ec27e4`
- **Show if:** (NOT `___ivn_2f1a61ebbf144312b1fddd48772e8805` (M_Finis_Sent_5Yrs is true)) is truthy

```markdown
Your case is  not yet eligible for expungement. You must wait until the five years are up.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did you you finish your sentence or probation or conditional…] = Yes | S50 |
| [Did you you finish your sentence or probation or conditional…] = No | S47 |

---

## S52 — Here is what your petition looks like so far.

- Afterpattern block id: `1571072` · type: `info` · Back button: yes
- Reached from: S41

**Body:**

```markdown
Here is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_644` (variable 37 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18); download file name pattern: `Felony Conviction petition (6-23)`
  - Sample output (filled with test answers): [block1571072__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571072__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S47 (when earlier answers: F_Conv_last_5 is true=true, F_Pend_Chg is true=true); S53 (when earlier answers: F_Conv_last_5 is true=false, F_Pend_Chg is true=false) |

---

## S53 — The End-- Your Felony Expungement Petitiion Click below for …

- Afterpattern block id: `1571076` · type: `info` · Back button: yes
- Reached from: S41, S52

**Body:**

```markdown
**The End-- Your Felony Expungement Petitiion**


Click below for your completed Felony petition. It will download.   No copy is saved in the App after it is closed.


You should read the petition carefully before closing this window. Not only to make sure it is accurate, but to ensure that all of your answers were completely transcribed into the petition.  For example, some of the blanks on the state form may  not be large enough to accept all of your answer. If your complete answer is not in the form, you can rephrase or shorten your answer. You can complete it using an addendum, which can be a simple typed or handwritten sheet.


After the petition is downloaded you should be able to open it and make correction. And of course, you may correct or add to it by hand after it is printed.
```

**Field 1** — type `acknowledgement` · variable `___ivn_189` (F_Get_Petition is true) · **required**

- Default: `true`

**Field 2** — type `note` · variable `___ivn_428`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_F_Get_Pet) and let me hear from you while it's fresh in your mind. Thanks.
```

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18*writable); download file name pattern: `[V4] -[V22]  -Felony-Conviction-Petition (6-23)`
  - Sample output (filled with test answers): [block1571076__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571076__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571076__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571076__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S47 |

---

## S54 — You have said you want to expunge more than one felony in th…

- Afterpattern block id: `1571061` · type: `question` · Back button: yes
- Reached from: S43

**Body:**

```markdown
You have said you want to expunge more than one felony in this case.
```

**Field 1** — type `yesnoradio` · variable `___ivn_90add5f3c252404f9e36ed6f2559b694` (F_Single_Incident is true) · **required**

```markdown
Are your convictions a series arising from a single incident?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are your convictions a series arising from a single incident…] = Yes | S32 |
| [Are your convictions a series arising from a single incident…] = No | S65 |

---

## S55 — Even if your conviction is a class D felony, certain serious…

- Afterpattern block id: `1571063` · type: `question` · Back button: yes
- Reached from: S44

**Body:**

```markdown
Even if your conviction is a class D felony, certain serious class D felonies are not eligible for expungement.


Felonies that have any one of the following attributes are not elogible:


1__It is a violation of Kentucky Revised Statute 189A.010 (Driving Unde the Influence - 4th Offense)


2__It is a violation of Kentucky Revised Statute 508.032 (Assault of family member or    member of an unmarried couple - 3rd Offense)


3__It  is a violation of Kentucky Revised Statute 519.055 (Impersonating a peace officer )


4__It involved abuse of a public office.


5__It is a sex offense.


6__It is an offense committed against a child.


7__It resulted in serious bodily injury or death
```

**Field 1** — type `yesnoradio` · variable `___ivn_9c2571ce23034a7496248a6b421c7687` (F_Seven_Exclusions is true) · **required**

```markdown
Does your cconviction have any of the above features?
```

**Field 2** — type `note` · variable `___ivn_87f02fc3604045278142c106230f3117`
- **Show if:** `___ivn_9c2571ce23034a7496248a6b421c7687` (F_Seven_Exclusions is true) is truthy

```markdown
Your conviction is not eoigible for an expungement.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Does your cconviction have any of the above features?] = Yes | S47 |
| [Does your cconviction have any of the above features?] = No | S66 |

---

## S56 — Acquittal 60 days go

- Afterpattern block id: `1571110` · type: `question` · Back button: yes
- Reached from: S45

**Body:**

```markdown
**Acquittal 60 days go**
```

**Field 1** — type `yesnoradio` · variable `___ivn_274` (NC_A_60_D is true)

```markdown
Have 60 days passed since your acquittal?
```

**Field 2** — type `note` · variable `___ivn_304`
- **Show if:** (NOT `___ivn_274` (NC_A_60_D is true)) is truthy

```markdown
You must wait until the 60 days have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have 60 days passed since your acquittal?] = Yes | S46 |
| [Have 60 days passed since your acquittal?] = No | S46 |

---

## S57 — The End-- Your Non-Conviction Expungement Petitiion Click be…

- Afterpattern block id: `1571126` · type: `info` · Back button: yes
- Reached from: S46, S58

**Body:**

```markdown
**The End-- Your Non-Conviction  Expungement Petitiion**


Click below for your completed Non-Conviction petition. It will download.   No copy is saved in the App after it is closed.


You should read the petition carefully before closing this window. Not only to make sure it is accurate, but to insure that all of your answers were completely transcribed into the petition.  In particular some of the blanks on the state form may  not be large enough to accept all of your answer. If your complete answer is not in the form you can rephrase or shorten your answer. You can complete it using an addendum, which can be a simple typed or handwritten sheet.


After the petition is downloaded you should be able to open it and make correction. And of course, you may correct or add to it by hand after it is printed.
```

**Field 1** — type `acknowledgement` · variable `___ivn_30` (NC_Download_NC_Pet is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Non_Conviction_Petition** (Afterpattern template id 30939, global id 8*writable); download file name pattern: `[V4] - [V121] -Non_Conviction_Petition`
  - Sample output (filled with test answers): [block1571126__Non_Conviction_Petition.pdf](generated-samples/block1571126__Non_Conviction_Petition.pdf) · extracted text: [block1571126__Non_Conviction_Petition.pdf.txt](generated-samples/block1571126__Non_Conviction_Petition.pdf.txt)
- `pdf` template **Addendum -Lower CT-Non_Conviction** (Afterpattern template id 30931, global id 12*writable); download file name pattern: `[V4] - [V121] Addendum-Lower-Ct` — only if (`___ivn_e99c07d2e8c44e16ba8128c1f0299462` (NC_In_other_Court?) has checked box "yes") is truthy
  - Sample output (filled with test answers): [variant_NC_other_court__Addendum_-Lower_CT-Non_Conviction.pdf](generated-samples/variant_NC_other_court__Addendum_-Lower_CT-Non_Conviction.pdf) · extracted text: [variant_NC_other_court__Addendum_-Lower_CT-Non_Conviction.pdf.txt](generated-samples/variant_NC_other_court__Addendum_-Lower_CT-Non_Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S47 |

---

## S58 — Here's what your petition looks like so far.

- Afterpattern block id: `1571124` · type: `info` · Back button: yes
- Reached from: S46

**Body:**

```markdown
Here's what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_673` (variable 51 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Non_Conviction_Petition** (Afterpattern template id 30939, global id 8); download file name pattern: `Non_Conviction_Petition`
  - Sample output (filled with test answers): [block1571106__Non_Conviction_Petition.pdf](generated-samples/block1571106__Non_Conviction_Petition.pdf) · extracted text: [block1571106__Non_Conviction_Petition.pdf.txt](generated-samples/block1571106__Non_Conviction_Petition.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S57 |

---

## S59 — In Jefferson County Jefferson County District Court requires…

- Afterpattern block id: `1571034` · type: `question` · Back button: yes
- Reached from: S47

**Body:**

```markdown
**In Jefferson County**


Jefferson County District Court requires a Redocket Form  in addition to a petition(s).  The form lists the case number(s) of the cases to be redocketed.  Fill in the the numbers by hand after it is printed. It should be filed with your Petition(s).  Since only Jefferson District Court requires the form you would not need it for Circuit Court cases in Jefferson County or District Court cases outside Jefferson County. To see a sample Redocket form click [here](https://drive.google.com/file/d/1ED1iK0HQd-OQdKUR3tBRDWr6jpDxIond/view?usp=sharing)[.](https://drive.google.com/file/d/1ED1iK0HQd-OQdKUR3tBRDWr6jpDxIond/view?usp=sharing)
```

**Field 1** — type `yesnoradio` · variable `___ivn_201` (ReDocket is true) · **required**

```markdown
Are any of your cases in Jefferson County District Court?
```

**Field 2** — type `note` · variable `___ivn_449`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_ReDocket) ](mailto:expungeky@gmail.com?subject=FeedbackReDocket)[and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are any of your cases in Jefferson County District Court?] = Yes | S67 |
| [Are any of your cases in Jefferson County District Court?] = No | S68 |

---

## S60 — Want to stop You have stated that your charge was dismissed …

- Afterpattern block id: `1571114` · type: `question` · Back button: yes
- Reached from: S48

**Body:**

```markdown
**Want to stop**


You have stated that your charge was dismissed with prejudice after July 14, 2020.


As noted the law changed in 2020 to provide that after that date cases in which 1) all the charges in the case were dismissed with prejudice 2) the dismissal(s) was not in exchange for a guilty plea to another offense and 3) the charges were either a felony or a misdemeanor (and not a lower level traffic offense)  would be expunged automatically.


Note:  You can ciick the "Continue Later" button in the upper right to receive a link that will allow you to resume this app from this point with your work preserved.


You can also finish this petition and decide later whether to file it.
```

**Field 1** — type `radio` · variable `___ivn_528` (NC_DWP_After_Stop?) · **required**

```markdown
Do you wish to stop this app and check to see if your case has been expunged automatically?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, I want to stop and see if my case has been dismissed  automatically. |
| `No` | No, I want to proceed with the petition. |

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you wish to stop this app and check to see if your case h…] = "Yes" | S47 |
| [Do you wish to stop this app and check to see if your case h…] = "No" | S69 |

---

## S61 — No Pending charges When the Legislature amended the statute …

- Afterpattern block id: `1571121` · type: `question` · Back button: yes
- Reached from: S48, S62, S63, S69

**Body:**

```markdown
**No Pending charges**


When the Legislature amended the statute effective July 15, 2020,  whether intentionally or inadvertently, they dropped a former requirement that you formally state that there were no further proceeding in your case. Nonetheless, you should probably not file a petition until your case is over. For example, if  there is a pending appeal you should wait until it is resolved.
```

**Field 1** — type `yesnoradio` · variable `___ivn_548` (NC_Pend charge? is true) · **required**

```markdown
Are there any pending charges or further proceedings in your case?
```

**Field 2** — type `note` · variable `___ivn_549`
- **Show if:** `___ivn_548` (NC_Pend charge? is true) is truthy

```markdown
Your case is not eligible for expungement.  Your case must be completely resolved.  After all charges are closed, depending on the resolution, this case may be expungable.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Are there any pending charges or further proceedings in your…] = Yes | S47 |
| [Are there any pending charges or further proceedings in your…] = No | S46 (when earlier answers: depends on a combination of earlier answers — see raw/edges.json paths); S47 (when earlier answers: depends on a combination of earlier answers — see raw/edges.json paths) |

---

## S62 — Three years ago You have stated that your charge was a felon…

- Afterpattern block id: `1571118` · type: `question` · Back button: yes
- Reached from: S49

**Body:**

```markdown
**Three years ago**


You have stated that your charge was a felony that was dismissed without prejudice.
```

**Field 1** — type `yesnoradio` · variable `___ivn_288` (NC_DWOP_F_3_Yr? is true) · **required**

```markdown
Was your case dismissed more than 3 years ago?
```

**Field 2** — type `note` · variable `___ivn_306`
- **Show if:** (NOT `___ivn_288` (NC_DWOP_F_3_Yr? is true)) is truthy

```markdown
You need to wait until the 3 years have passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your case dismissed more than 3 years ago?] = Yes | S61 |
| [Was your case dismissed more than 3 years ago?] = No | S47 |

---

## S63 — One year ago You have stated that your charge was a misdemea…

- Afterpattern block id: `1571119` · type: `question` · Back button: yes
- Reached from: S49

**Body:**

```markdown
**One year ago**


You have stated that your charge was a misdemeanor or a lower offense and was dismissed without prejudice.
```

**Field 1** — type `yesnoradio` · variable `___ivn_290` (NC_DWOP_M_1 is true)

```markdown
Was your case dismissed more than 1 year ago?
```

**Field 2** — type `note` · variable `___ivn_312`
- **Show if:** (NOT `___ivn_290` (NC_DWOP_M_1 is true)) is truthy

```markdown
You must wait until the year has passed.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your case dismissed more than 1 year ago?] = Yes | S61 |
| [Was your case dismissed more than 1 year ago?] = No | S47 |

---

## S64 — Agencies List all agencies that that might have a record of …

- Afterpattern block id: `1571092` · type: `question` · Back button: yes
- Reached from: S50

**Body:**

```markdown
**Agencies**


List all agencies that that might have a record of your arrest, your court proceeding or your sentence. You want all these agencies to get a copy of your expungement order.

Remember records may be held at multiple agencies.


The form says to list  agencies with their address.  However, the clerk will take abbreviations of well know state agencies and names without addresses of many others locally known agencies. If you're in doubt ask the clerk when you file. If you still do not have enought space use an attached sheet.


All cases should include the Administrative Office of the Courts (AOC), the Kentucky State Police (KSP). Also consider the sheriff for the county in which the charge arose, any Jail in that County (or adjoining county, if used), any municipal police force in the county, Kentucky  Dept of Corrections, any penitentiary or jail in which you served time, Department of Probation and Parole, any agency in any other county that had contact with your case (if for example, you were arrested on a bench warrant in another county). You may consider contacting the Circuit Court Clerk of the appropriate county for assistance. Click [Here](https://kycourts.gov/courts/clerks/pages/default.aspx) for a list of clerks and select the county you want.


If you look at the “rap” sheet portion of your KSP certification it may list police agencies connected with your case.


For example, appropriate Agencies in Jefferson County might include AOC, KSP, LMPD [Louisville metropolitan Police Department], LMDC [Louisville Metropolitan Department of Corrections],  and JCSD [Jefferson County Sheriff’s Department]. Other counties will have different agencies.
```

**Field 1** — type `area` · variable `___ivn_168` (M_Agencies)
- min/max: None / 600.0

**Field 2** — type `note` · variable `___ivn_319a5cb459b64317b550bf4571869be4`
- **Show if:** `___ivn_b939362f13f54e159d1bc6e04f98afcb` (M_Overflow is true) is truthy

```markdown
**NOTICE**: The form may not easily handle more than 300 characters. You have entered over 300 charactes. You can, as you prefer, shorten your answer or keep typing. If you keep typing your list of agencies it can have up to 600 characters, and your list will appear in  an addendum which you can attach to your petition.
```

**Field 3** — type `note` · variable `___ivn_433`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Misdemeanor_Agencies) and let me hear from you while it's fresh in your mind. Thanks.
```

**Field 4** — type `checkboxes` · variable `___ivn_653` (M_Petition_Progress_Agencies) · **required**

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you want to see how your petition is progressing click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [(no label)] = (text); [checkbox vn_653] = unchecked | S70 |
| [(no label)] = (text); [checkbox vn_653] = checked: Yes | S71 |

---

## S65 — Some Additional Information about you. It is important that …

- Afterpattern block id: `1571064` · type: `question` · Back button: yes
- Reached from: S54, S66

**Body:**

```markdown
**Some Additional Information about you.**


It is important that you present yourself in as favorable, but accurate, a light as possible. **Do not be shy**. Don't forget there is an "anything else" question at the end.


Do not hesitate to attach additional material (letters from you or others, certificates, etc.) to you petition. You can have someone help you compose your answers.
```

**Field 1** — type `area` · variable `___ivn_68` (F_Rehab_in_Prison)

```markdown
Did you complete any rehabilitative activities/programs in prison?  This includes, but not limited to: education, counseling, alcohol or substance abuse programs, parenting classes, and/or work programs.
```
- min/max: None / 160.0

**Field 2** — type `area` · variable `___ivn_69` (F_Rehab_Out)

```markdown
Since your release have you participated in any rehabilitative activities/programs?
```
- min/max: None / 250.0

**Field 3** — type `area` · variable `___ivn_70` (F_You_Have_Changed)

```markdown
How have you changed since being convicted or released (if incarcerated)?
```
- min/max: None / 300.0

**Field 4** — type `area` · variable `___ivn_71` (F_Law_Abiding)

```markdown
Give examples of how you have been living a law-abiding life since being convicted/released.
```
- min/max: None / 300.0

**Field 5** — type `area` · variable `___ivn_72` (F_Impact)

```markdown
What impact has a felony conviction had on your life?
```
- min/max: None / 300.0

**Field 6** — type `area` · variable `___ivn_73` (F_difference)

```markdown
If expungement is granted, how will this make a difference in your life?
```
- min/max: None / 300.0

**Field 7** — type `area` · variable `___ivn_74` (F_Add_Info_for_Judge)

```markdown
Is there anything else you would like the Court to know as it considers whether to grant or deny this Application?
```
- min/max: None / 300.0

**Field 8** — type `note` · variable `___ivn_424`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Felony_Additional_Info) and let me hear from you while it's fresh in your mind. Thanks.
```

**Field 9** — type `checkboxes` · variable `___ivn_630` (F_Progress_Extra_Info)

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | If you would like to see what your petition looks like so far, click this box. |

- Default: `{"Yes": false}`

**Next screen:**

| answer submitted | → next |
|---|---|
| [Did you complete any rehabilitative activities/programs in p…] = (text); [Since your release have you participated in any rehabilitati…] = (text); [How have you changed since being convicted or released if in…] = (text); [Give examples of how you have been living a law-abiding life…] = (text); [What impact has a felony conviction had on your life?] = (text); [If expungement is granted, how will this make a difference i…] = (text); [Is there anything else you would like the Court to know as i…] = (text); [checkbox vn_630] = unchecked | S32 |
| [Did you complete any rehabilitative activities/programs in p…] = (text); [Since your release have you participated in any rehabilitati…] = (text); [How have you changed since being convicted or released if in…] = (text); [Give examples of how you have been living a law-abiding life…] = (text); [What impact has a felony conviction had on your life?] = (text); [If expungement is granted, how will this make a difference i…] = (text); [Is there anything else you would like the Court to know as i…] = (text); [checkbox vn_630] = checked: Yes | S72 |

---

## S66 — Do you want to expunge more than one felony conviction in th…

- Afterpattern block id: `1613571` · type: `question` · Back button: yes
- Reached from: S55

**Field 1** — type `yesnoradio` · variable `___ivn_213d4131ff86483991249b62e878f217` (F_multiple_not_seven_excl is true) · **required**

```markdown
Do you want to expunge more than one felony conviction  in this case?
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you want to expunge more than one felony conviction in th…] = Yes | S65 |
| [Do you want to expunge more than one felony conviction in th…] = No | S65 |

---

## S67 — Redocket form Here is the redocket form Jefferson District C…

- Afterpattern block id: `1571037` · type: `info` · Back button: yes
- Reached from: S59

**Body:**

```markdown
**Redocket form**


Here is the redocket form Jefferson District Court requires.


After you print it out you will have to fill  in the case numbers.
```

**Field 1** — type `acknowledgement` · variable `___ivn_206` (Redocket_Display is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **2019 Re-Docket Form** (Afterpattern template id 30934, global id 4*writable); download file name pattern: `2019 Re-Docket Form`
  - Sample output (filled with test answers): [block1571037__2019_Re-Docket_Form.pdf](generated-samples/block1571037__2019_Re-Docket_Form.pdf) · extracted text: [block1571037__2019_Re-Docket_Form.pdf.txt](generated-samples/block1571037__2019_Re-Docket_Form.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S68 |

---

## S68 — In Forma Pauperus A Motion to proceed In Forma Pauperus seek…

- Afterpattern block id: `1571038` · type: `question` · Back button: yes
- Reached from: S59, S67

**Body:**

```markdown
In Forma Pauperus


A Motion to proceed In Forma Pauperus seeks to have the court waive your filing fees because you do not have adequate money. You can file this with your petition. If the court denies your motion to proceed In Forma Pauperus, you will be informed and will then have to pay the normal fees.


The financial information on the form will need to be filled in (your income, assets, etc.). If you have more than one case it will have to be copied and a separate form completed  (case number, etc.) for each case. Therefore it is easier to complete one form without the ase number filled in, copy it as many times as needed, and then write in the case number for each court.


You will find it easier to download and print a blank form and completer it by hand.


Even if you request a form now you are not obligated to use it.


If you fail to get a form now, you can get one later using the pulldown menu on the website.
```

**Field 1** — type `yesnoradio` · variable `___ivn_406` (IFP is true)

```markdown
Do you want a Motion to Proceed In Forma Pauperus?
```

**Field 2** — type `note` · variable `___ivn_450`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_In_Forma_Payperus) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Do you want a Motion to Proceed In Forma Pauperus?] = Yes | S73 |
| [Do you want a Motion to Proceed In Forma Pauperus?] = No | S74 |

---

## S69 — Sixty days You have stated that your case was dismissed with…

- Afterpattern block id: `1571115` · type: `question` · Back button: yes
- Reached from: S60

**Body:**

```markdown
**Sixty days**


You have stated that your case was dismissed with prejudice after July 15, 2020.
```

**Field 1** — type `radio` · variable `___ivn_298` (NC_DWP_60D) · **required**

```markdown
Have 60 days passed since your case was dismissed with prejudice?
```

| stored value | choice label (verbatim) |
|---|---|
| `Yes` | Yes, my case was dismissed over 60 days ago. |
| `No` | No, my case was dismissed less than 60 days ago. |

**Field 2** — type `note` · variable `___ivn_305`
- **Show if:** (`___ivn_298` (NC_DWP_60D) == "No") is truthy

```markdown
You must wait until the 60 days have passed.
```

**Field 3** — type `note` · variable `___ivn_445`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_NC_DWP_60Days) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Have 60 days passed since your case was dismissed with preju…] = "Yes" | S61 |
| [Have 60 days passed since your case was dismissed with preju…] = "No" | S61 |

---

## S70 — Affirmations Remember : When you sign the petition you will …

- Afterpattern block id: `1571095` · type: `question` · Back button: yes
- Reached from: S64, S71

**Body:**

```markdown
**Affirmations**


**Remember**:

When you sign  the petition you will affirm that the following five statements are true:


No. 1  The Defendant was convicted of the misdemeanor(s), violation(s) or traffic infraction(s) charged above.


No. 2   The above-stated offense(s) is/are not a sex offense(s) or an offense(s) committed against a child.


No. 3  The Defendant has not, been convicted of a felony or misdemeanor in the five years prior to the filing of this Petition.


No. 4  The offense(s) is/are not subject to enhancement for a second or subsequent offense or the time for such enhancement has expired.


No. 5   No proceeding concerning a felony or misdemeanor is pending or being instituted against Defendant.


Those affirmations will be raised now in the form of questions.
```

**Field 1** — type `yesnoradio` · variable `___ivn_368` (M_Sex_Off is true) · **required**

```markdown
Was your offense a sex offense or an offense committed against a child?
```

**Field 2** — type `note` · variable `___ivn_374`
- **Show if:** `___ivn_368` (M_Sex_Off is true) is truthy

```markdown
Your conviction (being  a sex offense or an offense committed against a child) is not eligible for an expungement.
```

**Field 3** — type `yesnoradio` · variable `___ivn_369` (M_5yr is true) · **required**

```markdown
Have you been convicted of a felony or a misdemeanor in the past five years? Remember traffic violations don't count.
```

**Field 4** — type `note` · variable `___ivn_375`
- **Show if:** `___ivn_369` (M_5yr is true) is truthy

```markdown
You are not eligible. You must wait until you have been clean for five years.
```

**Field 5** — type `yesnoradio` · variable `___ivn_370` (M_Enhanc is true) · **required**

```markdown
Is the offense one that is subject to an enhanced penalty if  there is a repeat offense.
```

**Field 6** — type `yesnoradio` · variable `___ivn_376` (M_Enhanc_Pass is true)
- **Show if:** `___ivn_370` (M_Enhanc is true) is truthy

```markdown
Has the time for such enhancement passed?
```

**Field 7** — type `note` · variable `___ivn_377`
- **Show if:** (NOT `___ivn_376` (M_Enhanc_Pass is true)) is truthy

```markdown
You are not eligible. You must wait until the enhancement period has passed.
```

**Field 8** — type `yesnoradio` · variable `___ivn_372` (M_Pend_Chg is true) · **required**

```markdown
Do you have any pending or anticipated Felony or Misdemeanor charges?
```

**Field 9** — type `note` · variable `___ivn_378`
- **Show if:** `___ivn_372` (M_Pend_Chg is true) is truthy

```markdown
You are not eligible. You must wait until your pending charges are resolved.
```

**Field 10** — type `note` · variable `___ivn_434`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Misdemeanonr_Afirmations) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = Yes; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = Yes; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = Yes; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S75 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = Yes; [Has the time for such enhancement passed?] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = Yes | S47 |
| [Was your offense a sex offense or an offense committed again…] = No; [Have you been convicted of a felony or a misdemeanor in the …] = No; [Is the offense one that is subject to an enhanced penalty if…] = No; [Do you have any pending or anticipated Felony or Misdemeanor…] = No | S75 |

---

## S71 — This is how your petition looks so far.

- Afterpattern block id: `1571094` · type: `info` · Back button: yes
- Reached from: S64

**Body:**

```markdown
This is how your petition looks so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_656` (variable 49 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template ** Misdemeanor  Conviction** (Afterpattern template id 30938, global id 2); download file name pattern: `Misdemeanor-Conviction-Petition`
  - Sample output (filled with test answers): [block1571094___Misdemeanor__Conviction.pdf](generated-samples/block1571094___Misdemeanor__Conviction.pdf) · extracted text: [block1571094___Misdemeanor__Conviction.pdf.txt](generated-samples/block1571094___Misdemeanor__Conviction.pdf.txt)
- `pdf` template **Addendum-Lower court-Misdemeaor-Conviction** (Afterpattern template id 30933, global id 11); download file name pattern: `Addendum-Lower-Court` — only if `___ivn_03fc832455924db4934045bd6360546c` (M_Was_in_Other Court is true) is truthy
  - Sample output (filled with test answers): [block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf](generated-samples/block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf) · extracted text: [block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt](generated-samples/block1571094__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S70 |

---

## S72 — This is what your petition looks like so far.

- Afterpattern block id: `1571065` · type: `info` · Back button: yes
- Reached from: S65

**Body:**

```markdown
This is what your petition looks like so far.
```

**Field 1** — type `acknowledgement` · variable `___ivn_633` (variable 10 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **Felony Conviction petition (6-23)** (Afterpattern template id 30929, global id 18); download file name pattern: `Felony Conviction petition (6-23)`
  - Sample output (filled with test answers): [block1571072__Felony_Conviction_petition_(6-23).pdf](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf) · extracted text: [block1571072__Felony_Conviction_petition_(6-23).pdf.txt](generated-samples/block1571072__Felony_Conviction_petition_%286-23%29.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S32 |

---

## S73 — Here is your motion to Proceed In Forma pauperus.

- Afterpattern block id: `1571039` · type: `info` · Back button: yes
- Reached from: S68

**Body:**

```markdown
Here is your motion to Proceed In Forma pauperus.
```

**Field 1** — type `acknowledgement` · variable `___ivn_408` (variable 1 is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template **In Forma Pauperis** (Afterpattern template id 30937, global id 9*writable); download file name pattern: `In Forma Pauperis`
  - Sample output (filled with test answers): [block1571039__In_Forma_Pauperis.pdf](generated-samples/block1571039__In_Forma_Pauperis.pdf) · extracted text: [block1571039__In_Forma_Pauperis.pdf.txt](generated-samples/block1571039__In_Forma_Pauperis.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S74 |

---

## S74 — Now that you have completed the required forms you need to f…

- Afterpattern block id: `1571040` · type: `info` · Back button: yes
- Reached from: S68, S73

**Body:**

```markdown
Now that you have completed the required forms you need to file them.


Each Felony or Misdemeanor Petition should be accompanied by a copy of the Kentucky State Police certification.


Non-conviction petitions do not need a KSP certification.


You may sign the petition before the Circuit Clerk or have your signature notarized before sending it to the Circuit Clerk.


Each petition should be filed with the Circuit (not county) Clerk in the county in which the case arose.


For a listing of Circuit Court Clerks together with their locations, hours, phone numbers, etc. click [Here](https://kycourts.gov/courts/clerks/pages/default.aspx).
```

**Field 1** — type `acknowledgement` · variable `___ivn_216` (Filing_Pet is true) · **required**

- Default: `true`

**Field 2** — type `note` · variable `___ivn_451`

```markdown
If you want to make a suggestion or report a glitch click [HERE](mailto:expungeky@gmail.com?subject=Feedback_Filing_Petition) and let me hear from you while it's fresh in your mind. Thanks.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S76 |

---

## S75 — The End-- Your Misdemeanor Expungement Petitiion Click below…

- Afterpattern block id: `1571097` · type: `info` · Back button: yes
- Reached from: S70

**Body:**

```markdown
**The End-- Your Misdemeanor  Expungement Petitiion**


Click below for your completed Misdemeanor petition. It will download.   No copy is saved in the App after it is closed.


You should read the petition carefully before closing this window. Not only to make sure it is accurate, but to ensure that all of your answers were completely transcribed into the petition. Some of the blanks on the state form may  not be large enough to accept all of your answer. If your complete answer is not in the form you can rephrase or shorten your answer. You can complete it using an addendum, which can be a simple typed or handwritten sheet.



After the petition is downloaded you should be able to open it and make correction. And of course, you may correct or add to it by hand after it is printed.
```

**Field 1** — type `acknowledgement` · variable `___ivn_28` (M_download_Misd_Pet is true) · **required**

- Default: `true`

**Documents generated on this screen** (the live app attaches only the template(s) whose condition matches the user's answers):

- `pdf` template ** Misdemeanor  Conviction** (Afterpattern template id 30938, global id 2*writable); download file name pattern: `[V4] -[V87] -Misdemeanor-Conviction-Petition`
  - Sample output (filled with test answers): [variant_Misd_VS275___Misdemeanor__Conviction.pdf](generated-samples/variant_Misd_VS275___Misdemeanor__Conviction.pdf) · extracted text: [variant_Misd_VS275___Misdemeanor__Conviction.pdf.txt](generated-samples/variant_Misd_VS275___Misdemeanor__Conviction.pdf.txt)
- `pdf` template **Addendum-Lower court-Misdemeaor-Conviction** (Afterpattern template id 30933, global id 11*writable); download file name pattern: `[V4] - [V87] - Addendum-Lower-Court` — only if `___ivn_03fc832455924db4934045bd6360546c` (M_Was_in_Other Court is true) is truthy
  - Sample output (filled with test answers): [variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction.pdf](generated-samples/variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction.pdf) · extracted text: [variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt](generated-samples/variant_Misd_other_court__Addendum-Lower_court-Misdemeaor-Conviction.pdf.txt)

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S47 |

---

## S76 — Feedback Request We would appreciate your feedback. Particul…

- Afterpattern block id: `1571041` · type: `question` · Back button: yes
- Reached from: S74

**Body:**

```markdown
**Feedback Request**


We would appreciate your feedback. Particularly if you have found erors [sic] or have  suggestions (small or large) to improve this app.
```

**Field 1** — type `yesnoradio` · variable `___ivn_226` (Will_leave_feedback is true) · **required**

```markdown
Will you supply feedback?
```

**Field 2** — type `area` · variable `___ivn_240` (Feedback)
- **Show if:** `___ivn_226` (Will_leave_feedback is true) is truthy

```markdown
Type your feedback here:
```
- min/max: None / 400.0

**Field 3** — type `text` · variable `___ivn_241` (User_Email)
- **Show if:** `___ivn_226` (Will_leave_feedback is true) is truthy

```markdown
Your email (optional)
```

**Next screen:**

| answer submitted | → next |
|---|---|
| [Will you supply feedback?] = No | S77 |

---

## S77 — Hopefully, you have found this app useful.

- Afterpattern block id: `1571042` · type: `final` · Back button: yes
- Reached from: S76

**Body:**

```markdown
Hopefully, you have found this app useful.




```

**Field 1** — type `note` · variable `___ivn_ef7d1b14a9f24faaa1e955cf4d7dcff0`
- **Show if:** `___ivn_226` (Will_leave_feedback is true) is truthy

```markdown
Thanks for your feedback
```

**Field 2** — type `note` · variable `___ivn_b1c0994cfa3449cc95c3724816845a88`

```markdown
To exit the app close your browser window.
```

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S78 |

---

## S78 — Thank you for using this app. Your session is complete.

- Afterpattern block id: `session-end` · type: `final` · Back button: yes
- Reached from: S77

**Body:**

```markdown
Thank you for using this app. Your session is complete.
```

*End of app.*

---
