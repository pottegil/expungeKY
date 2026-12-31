# Felony flow: field map for the official AOC-496.3 (application) and AOC-496.4 (order)

Prefix `P.` = AOC-496.3 (Application to Vacate and Expunge Felony Conviction, Rev. 6-23, 3 pages), `O.` = AOC-496.4 (Order, 4 pages). Widgets are listed in legend order (`496.3.legend.md`, `496.4.legend.md`). The first column is the legend row number; "=n" marks one widget of a radio-style group (the on-state). Rule vocabulary and condition names (`F.SINGLE_1D`, `F.MULTIPLE_1D`, `OVERFLOW.felony`) are those of `src/pdf/petition/mapping.ts`.

Condition shorthand used below:
- PARDON = `F_Pardon` (`___ivn_6b93e2174bce45228f9318483dc47f7d`) is Yes.
- LIST1 = `F_On_List` Yes AND `F_Multiple_List_Felonies` No. SERIES = `F_On_List` Yes AND `F_Multiple_List_Felonies` Yes AND `F_Single_Incident` Yes.
- `F.SINGLE_1D` / `F.MULTIPLE_1D` are the app's computed "(1)(d)" variables. The boxes of one group are mutually exclusive: precedence PARDON, LIST1, SERIES, F.SINGLE_1D, F.MULTIPLE_1D; never more than one ticked.
- Variable ids in the rules are the author's names from `docs/04-petition-app/variables.md`.

## Decided 2026-12-30

- F-1: the installment plan request (AOC-496.3 page 3) is filled from screen S79 (`x_installment_*`); the order's installment section stays blank for the judge. P.57 is ticked when the plan is Yes; P.58 gets the amount without a leading "$" (the form prints its own); P.59 gets the frequency (on-states `1` weekly, `2` every other week, `3` twice per month, `4 ` monthly with a trailing space, `5` other); P.60 the description when the frequency is other. Plan No or unanswered: all four blank.
- Kept as built: F-2 the order's B(1)-(4) box pre-ticked like item 2; F-3 long section 7 answers printed in full, font shrinking; F-4 250+ characters of agencies prints SEE ADDENDUM (first line, the rest INTENTIONALLY LEFT BLANK) on both forms, addendum attached; F-5 date of birth and SSN also on the order; F-6 county matched to the list ignoring case, spacing and a trailing "County"/"Co.", else the typed text; F-7 several listed felonies not from one incident tick the KRS 431.073(1)(d) "multiple" box.
- M-7: all charge grids fill the left column, then the right (already so here).

## 1. Table

# | full name | page | what the form asks here | rule | old-mapping field | confidence
--- | --- | --- | --- | --- | --- | ---
P1 | `P.1 Case Number` | 1 | Case number (header) | answer(F_Case_Number ___ivn_22, item) | F_Case_Number | high
P2 | `P.2` | 1 | Court (header) | answer(F_Court ___ivn_476, item) | F_Court | high
P3 | `P.3 County Dropdown` | 1 | County (header dropdown) | choice(F_County ___ivn_33, item, county): option whose name equals the typed county, ignoring case, spaces and a trailing "County"; no match = left empty | F_County (text); old left the "3 County Dropdown" empty | medium
P4 | `P.4` | 1 | Division (header) | answer(F_Division ___ivn_34, item) | F_Division | high
P5 | `P.5` | 1 | Defendant name | answer(Full_Name ___ivn_4, global) | Full_Name, Full_Name*t*182738 | high
P6 | `P.6` | 1 | Defendant address line 1 | answer(Street_Address ___ivn_5, global) | Street_Address | high
P7 | `P.7` | 1 | Address line 2 (city, state, zip) | answer(City__State__Zip_Code ___ivn_6, global) | City__State__Zip_Code | high
P8 | `P.8` | 1 | Phone area code | part(Phone_Number ___ivn_7, global, areaCode): digits only, drop a leading 1, first 3 of 10 digits; if not 10 digits leave empty | Phone_Number (whole number in one field) | medium
P9 | `P.9` | 1 | Phone number after area code | part(Phone_Number ___ivn_7, global, phoneRest): last 7 digits as NNN-NNNN; if the answer is not 10 digits, the answer as typed here and area code empty | Phone_Number | medium
P10 | `P.10` | 1 | Jail ID number | answer(F_Jail_ID ___ivn_35, item) | F_Jail_ID | high
P11 | `P.11` | 1 | Defendant's birthdate | answer(DOB ___ivn_8, global) | DOB | high
P12 | `P.12` | 1 | Defendant's SSN | answer(SSN ___ivn_9, global) | SSN | high
P13 | `P.13` | 1 | Violation/arrest date | answer(F_Arrest_Date ___ivn_36, item) | F_Arrest_Date | high
P14 | `P.14` | 1 | Charge (felony case), slot 1 of 6 (left column down, then right) | answer(F_Charge_1 ___ivn_506, item) | F_Charge_1 | high
P15 | `P.15` | 1 | Charge (felony case), slot 2 of 6 (left column down, then right) | answer(F_Charge_2 ___ivn_507, item) | F_Charge_2 | high
P16 | `P.16` | 1 | Charge (felony case), slot 3 of 6 (left column down, then right) | answer(F_Charge_3 ___ivn_508, item) | F_Charge_3 | high
P17 | `P.17` | 1 | Charge (felony case), slot 4 of 6 (left column down, then right) | answer(F_Charge_4 ___ivn_509, item) | F_Charge_4 | high
P18 | `P.18` | 1 | Charge (felony case), slot 5 of 6 (left column down, then right) | answer(F_Charge_5 ___ivn_510, item) | F_Charge_5 | high
P19 | `P.19` | 1 | Charge (felony case), slot 6 of 6 (left column down, then right) | answer(F_Charge_6 ___ivn_511, item) | F_Charge_6 | high
P20 | `P.20` | 1 | District court case no. (underlying case) | answer(F_Lower_Ct_Case_No ___ivn_48, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_Ct_Case_No (old also printed constant label "LOWER CT CASE NO.") | high
P21 | `P.21` | 1 | District court charge, slot 1 of 6 | answer(F_Lower_CT_Charge_1 ___ivn_49, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_1 | high
P22 | `P.22` | 1 | District court charge, slot 2 of 6 | answer(F_Lower_CT_Charge_2 ___ivn_50, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_2 | high
P23 | `P.23` | 1 | District court charge, slot 3 of 6 | answer(F_Lower_CT_Charge_3 ___ivn_51, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_3 | high
P24 | `P.24` | 1 | District court charge, slot 4 of 6 | answer(F_Lower_CT_Charge_4 ___ivn_52, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_4 | high
P25 | `P.25` | 1 | District court charge, slot 5 of 6 | answer(F_Lower_CT_Charge_5 ___ivn_53, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_5 | high
P26 | `P.26` | 1 | District court charge, slot 6 of 6 | answer(F_Lower_CT_Charge_6 ___ivn_54, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_6 | high
P27 | `P.27=1` | 1 | 2: single listed felony, KRS 431.073(1)(a) | state(1, when F_On_List = Yes AND F_Multiple_List_Felonies = No (and not PARDON)) | F_On_List is true*t*182719 + F_Multiple_List_Felonies is false*t*182739 | high
P28 | `P.27=2` | 1 | 2: series of listed felonies, single incident | state(2, when F_On_List = Yes AND F_Multiple_List_Felonies = Yes AND F_Single_Incident = Yes (and not PARDON)) | F_Single_Incident is true*t*182740 + F_On_List is true*t*182720 | high
P29 | `P.27=3` | 1 | 2: full pardon by the Governor | state(3, when F_Pardon (___ivn_6b93...) = Yes) | F_Pardon is true | high
P30 | `P.27=4` | 1 | 2: one eligible offense under (1)(d) | state(4, when F.SINGLE_1D (class D, no exclusions, one conviction; reached only via F_On_List = No, F_Class_D = Yes) and not PARDON) | F_Single_(1)(d) is true*t*182722 | high
P31 | `P.27=5` | 1 | 2: multiple eligible offenses under (1)(d) | state(5, when F.MULTIPLE_1D and not PARDON) | F_Multiple_(1)(d) is true*t*182977 | high
P32 | `P.28` | 2 | 6. Victims (line 1 of 3) | lines(F_Victims ___ivn_512, item, [P32, P33, P34]) | F_Victims (one multi-line field) | high
P33 | `P.29` | 2 | 6. Victims (line 2) | lines, as above | F_Victims | high
P34 | `P.30` | 2 | 6. Victims (line 3) | lines, as above | F_Victims | high
P35 | `P.31` | 2 | 7a. Rehab programs in prison (line 1 of 3) | lines(F_Rehab_in_Prison ___ivn_68, item, [P35, P36, P37]) when F.SINGLE_1D or F.MULTIPLE_1D | F_Rehab_in_Prison | medium
P36 | `P.32` | 2 | 7a. Rehab programs in prison (line 2 of 3) | lines, as line 1 | F_Rehab_in_Prison | medium
P37 | `P.33` | 2 | 7a. Rehab programs in prison (line 3 of 3) | lines, as line 1 | F_Rehab_in_Prison | medium
P38 | `P.34` | 2 | 7b. Rehab since release (line 1 of 3) | lines(F_Rehab_Out ___ivn_69, item, [P38, P39, P40]) when F.SINGLE_1D or F.MULTIPLE_1D | F_Rehab_Out | medium
P39 | `P.35` | 2 | 7b. Rehab since release (line 2 of 3) | lines, as line 1 | F_Rehab_Out | medium
P40 | `P.36` | 2 | 7b. Rehab since release (line 3 of 3) | lines, as line 1 | F_Rehab_Out | medium
P41 | `P.37` | 2 | 7c. How you have changed (line 1 of 3) | lines(F_You_Have_Changed ___ivn_70, item, [P41, P42, P43]) when F.SINGLE_1D or F.MULTIPLE_1D | F_You_Have_Changed | medium
P42 | `P.38` | 2 | 7c. How you have changed (line 2 of 3) | lines, as line 1 | F_You_Have_Changed | medium
P43 | `P.39` | 2 | 7c. How you have changed (line 3 of 3) | lines, as line 1 | F_You_Have_Changed | medium
P44 | `P.40` | 2 | 7d. Law-abiding life examples (line 1 of 3) | lines(F_Law_Abiding ___ivn_71, item, [P44, P45, P46]) when F.SINGLE_1D or F.MULTIPLE_1D | F_Law_Abiding | medium
P45 | `P.41` | 2 | 7d. Law-abiding life examples (line 2 of 3) | lines, as line 1 | F_Law_Abiding | medium
P46 | `P.42` | 2 | 7d. Law-abiding life examples (line 3 of 3) | lines, as line 1 | F_Law_Abiding | medium
P47 | `P.43` | 2 | 7e. Impact of felony conviction (line 1 of 3) | lines(F_Impact ___ivn_72, item, [P47, P48, P49]) when F.SINGLE_1D or F.MULTIPLE_1D | F_Impact | medium
P48 | `P.44` | 2 | 7e. Impact of felony conviction (line 2 of 3) | lines, as line 1 | F_Impact | medium
P49 | `P.45` | 2 | 7e. Impact of felony conviction (line 3 of 3) | lines, as line 1 | F_Impact | medium
P50 | `P.46` | 2 | 7f. Difference if expunged (line 1 of 3) | lines(F_difference ___ivn_73, item, [P50, P51, P52]) when F.SINGLE_1D or F.MULTIPLE_1D | F_difference | medium
P51 | `P.47` | 2 | 7f. Difference if expunged (line 2 of 3) | lines, as line 1 | F_difference | medium
P52 | `P.48` | 2 | 7f. Difference if expunged (line 3 of 3) | lines, as line 1 | F_difference | medium
P53 | `P.49` | 2 | 7g. Anything else for the Court (line 1 of 2) | lines(F_Add_Info_for_Judge ___ivn_74, item, [P53, P54]) when F.SINGLE_1D or F.MULTIPLE_1D | F_Add_Info_for_Judge | medium
P54 | `P.50` | 2 | 7g. Anything else for the Court (line 2 of 2) | lines, as line 1 | F_Add_Info_for_Judge | medium
P55 | `P.51` | 2 | Agencies to expunge records (line 1 of 4) | lines(F_Agencies ___ivn_187, item, [P55, P56, P57, P58]) when not OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...); constant("SEE ADDENDUM", when OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...)) in P55 and constant("INTENTIONALLY LEFT BLANK", when OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...)) in P56-P58; sources constants.json final See_Addendum*t*182713 / Left_Blank*t*182711 | F_Agencies*t*182709/182710, See_Addendum*t*182713/4/7/8, Left_Blank*t*182711/2/5/6 | medium
P56 | `P.52` | 2 | Agencies to expunge records (line 2 of 4) | as P55 | F_Agencies*t*182709/182710, See_Addendum*t*182713/4/7/8, Left_Blank*t*182711/2/5/6 | medium
P57 | `P.53` | 2 | Agencies to expunge records (line 3 of 4) | as P55 | F_Agencies*t*182709/182710, See_Addendum*t*182713/4/7/8, Left_Blank*t*182711/2/5/6 | medium
P58 | `P.54` | 2 | Agencies to expunge records (line 4 of 4) | as P55 | F_Agencies*t*182709/182710, See_Addendum*t*182713/4/7/8, Left_Blank*t*182711/2/5/6 | medium
P59 | `P.55` | 3 | Signature date (page 3) | blank(user) | new | high
P60 | `P.56` | 3 | Signature date, year | blank(user) | new | high
P61 | `P.58` | 3 | Installment plan: amount to pay | answer(x_installment_amount, item) without a leading "$", when x_installment_plan | new | high
P62 | `P.60` | 3 | Installment plan: "other" frequency text | answer(x_installment_other, item) when x_installment_plan and frequency = other | new | high
P63 | `P.57` | 3 | Request installment plan (box) | check(when x_installment_plan) | new | high
P64 | `P.59=1` | 3 | Installment frequency: weekly | state "1" when x_installment_plan and x_installment_frequency = weekly | new | high
P65 | `P.59=2` | 3 | Installment frequency: every other week | state "2" when x_installment_plan and x_installment_frequency = every_other_week | new | high
P66 | `P.59=3` | 3 | Installment frequency: twice per month | state "3" when x_installment_plan and x_installment_frequency = twice_per_month | new | high
P67 | `P.59=4` | 3 | Installment frequency: monthly | state "4 " when x_installment_plan and x_installment_frequency = monthly | new | high
P68 | `P.59=5` | 3 | Installment frequency: other | state "5" when x_installment_plan and x_installment_frequency = other | new | high
P69 | `P.Reset Form` | 3 | Reset Form button | blank (button, not a data field) | new | high
P70 | `P.Print Form` | 3 | Print Form button | blank (button, not a data field) | new | high
O1 | `O.2` | 1 | Court (header) | answer(F_Court ___ivn_476, item) | F_Court | high
O2 | `O.3 County Dropdown` | 1 | County (header dropdown) | choice(F_County ___ivn_33, item, county), as P3 | F_County | medium
O3 | `O.4` | 1 | Division (header) | answer(F_Division ___ivn_34, item) | F_Division | high
O4 | `O.5` | 1 | Defendant name | answer(Full_Name ___ivn_4, global) | Full_Name | high
O5 | `O.6` | 1 | Defendant address line 1 | answer(Street_Address ___ivn_5, global) | Street_Address | high
O6 | `O.7` | 1 | Address line 2 | answer(City__State__Zip_Code ___ivn_6, global) | City__State__Zip_Code | high
O7 | `O.8` | 1 | Phone area code | part(Phone_Number, global, areaCode), as P8 | Phone_Number | medium
O8 | `O.9` | 1 | Phone number after area code | part(Phone_Number, global, phoneRest), as P9 | Phone_Number | medium
O9 | `O.10` | 1 | Jail ID number | answer(F_Jail_ID ___ivn_35, item) | F_Jail_ID | high
O10 | `O.11` | 1 | Defendant's birthdate | answer(DOB ___ivn_8, global) | DOB | medium
O11 | `O.12` | 1 | Defendant's SSN | answer(SSN ___ivn_9, global) | SSN | medium
O12 | `O.13` | 1 | Violation/arrest date | answer(F_Arrest_Date ___ivn_36, item) | F_Arrest_Date | high
O13 | `O.14` | 1 | Charge requested to be expunged, slot 1 of 6 | answer(F_Charge_1 ___ivn_506, item) | F_Charge_1 | high
O14 | `O.15` | 1 | Charge requested to be expunged, slot 2 of 6 | answer(F_Charge_2 ___ivn_507, item) | F_Charge_2 | high
O15 | `O.16` | 1 | Charge requested to be expunged, slot 3 of 6 | answer(F_Charge_3 ___ivn_508, item) | F_Charge_3 | high
O16 | `O.17` | 1 | Charge requested to be expunged, slot 4 of 6 | answer(F_Charge_4 ___ivn_509, item) | F_Charge_4 | high
O17 | `O.18` | 1 | Charge requested to be expunged, slot 5 of 6 | answer(F_Charge_5 ___ivn_510, item) | F_Charge_5 | high
O18 | `O.18a` | 1 | Charge requested to be expunged, slot 6 of 6 | answer(F_Charge_6 ___ivn_511, item) | F_Charge_6 | high
O19 | `O.19` | 1 | District court case no. | answer(F_Lower_Ct_Case_No ___ivn_48, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_Ct_Case_No | high
O20 | `O.20` | 1 | District court charge, slot 1 of 6 | answer(F_Lower_CT_Charge_1 ___ivn_49, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_1 | high
O21 | `O.21` | 1 | District court charge, slot 2 of 6 | answer(F_Lower_CT_Charge_2 ___ivn_50, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_2 | high
O22 | `O.22` | 1 | District court charge, slot 3 of 6 | answer(F_Lower_CT_Charge_3 ___ivn_51, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_3 | high
O23 | `O.23` | 1 | District court charge, slot 4 of 6 | answer(F_Lower_CT_Charge_4 ___ivn_52, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_4 | high
O24 | `O.24` | 1 | District court charge, slot 5 of 6 | answer(F_Lower_CT_Charge_5 ___ivn_53, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_5 | high
O25 | `O.25` | 1 | District court charge, slot 6 of 6 | answer(F_Lower_CT_Charge_6 ___ivn_54, item) when F_Lower_Court (___ivn_44) = "F Lower Court Yes" (___shortcut_45_choice) | F_Lower_CT_Charge_6 | high
O26 | `O.28=1` | 1 | B(1): one listed offense, (1)(a) (court finding) | state(1, when F_On_List = Yes AND F_Multiple_List_Felonies = No (and not PARDON)) | F_On_List is true*t*182719 + F_Multiple_List_Felonies is false*t*182739 (second widget) | low
O27 | `O.28=2` | 1 | B(2): series of listed offenses, single incident (court finding) | state(2, when F_On_List = Yes AND F_Multiple_List_Felonies = Yes AND F_Single_Incident = Yes (and not PARDON)) | F_Single_Incident is true*t*182740 + F_On_List is true*t*182720 (second) | low
O28 | `O.28=3` | 1 | B(3): full pardon (court finding) | state(3, when F_Pardon (___ivn_6b93...) = Yes) | F_Pardon is true*t*182745 | low
O29 | `O.28=4` | 1 | B(4): one eligible offense, (1)(d) (court finding) | state(4, when F.SINGLE_1D (class D, no exclusions, one conviction; reached only via F_On_List = No, F_Class_D = Yes) and not PARDON) | F_Single_(1)(d) is true*t*182741 | low
O30 | `O.28=5` | 1 | B(4): multiple eligible offenses, (1)(d) (court finding) | state(5, when F.MULTIPLE_1D and not PARDON) | F_Multiple_(1)(d) is true*t*186652 | low
O31 | `O.26=Yes` | 1 | (1) Objection from Commonwealth/County Attorney: Yes | blank(court) | new | high
O32 | `O.26=No` | 1 | (1) Objection ...: No | blank(court) | new | high
O33 | `O.27=Yes` | 1 | (2) Response from victim(s): Yes | blank(court) | new | high
O34 | `O.27=No` | 1 | (2) Response from victim(s): No | blank(court) | new | high
O35 | `O.30` | 2 | I.E Other findings line 1 | blank(court) | new | high
O36 | `O.31` | 2 | I.E line 2 | blank(court) | new | high
O37 | `O.32` | 2 | I.E line 3 | blank(court) | new | high
O38 | `O.33` | 2 | I.E line 4 | blank(court) | new | high
O39 | `O.34` | 2 | I.E line 5 | blank(court) | new | high
O40 | `O.37` | 2 | II.A(4) other matter line 1 | blank(court) | new | high
O41 | `O.38` | 2 | II.A(4) line 2 | blank(court) | new | high
O42 | `O.39` | 2 | II.A(4) line 3 | blank(court) | new | high
O43 | `O.40` | 2 | II.A(4) line 4 | blank(court) | new | high
O44 | `O.41` | 2 | II.A(4) line 5 | blank(court) | new | high
O45 | `O.29` | 2 | I.D finding: rehabilitated, no recidivism threat | blank(court) | new | high
O46 | `O.35` | 2 | II.A: hearing held and evidence heard | blank(court) | new | high
O47 | `O.36=1` | 2 | II.A: Defendant Proved | blank(court) | new | high
O48 | `O.36=2` | 2 | II.A: Defendant Did Not Prove | blank(court) | new | high
O49 | `O.42=1` | 2 | II.A: circumstances Warrant | blank(court) | new | high
O50 | `O.42=2` | 2 | II.A: circumstances Do Not Warrant | blank(court) | new | high
O51 | `O.1 Case Number` | 1 | Case number (page 1 header) | answer(F_Case_Number ___ivn_22, item) | F_Case_Number | high
O52 | `O.1 Case Number` | 2 | Case number (page 2 header, same field as 51) | as O1 Case Number (one field, repeated widget) | F_Case_Number | high
O53 | `O.1 Case Number` | 3 | Case number (page 3 header, same field as 51) | as O1 Case Number (one field, repeated widget) | F_Case_Number | high
O54 | `O.1 Case Number` | 4 | Case number (page 4 header, same field as 51) | as O1 Case Number (one field, repeated widget) | F_Case_Number | high
O55 | `O.43=1` | 3 | III: Application DENIED | blank(court) | new | high
O56 | `O.43=2` | 3 | III: Application GRANTED | blank(court) | new | high
O57 | `O.49=1` | 3 | Pay expungement fee: in full | blank(court) | new | high
O58 | `O.49=2` | 3 | Pay expungement fee: installments | blank(court) | new | high
O59 | `O.51` | 3 | IV: installment plan beginning (box) | blank(court) | new | high
O60 | `O.55=1` | 3 | IV: installment frequency: weekly | blank(court) | new | high
O61 | `O.55=2` | 3 | IV: installment frequency: every other week | blank(court) | new | high
O62 | `O.55=3` | 3 | IV: installment frequency: twice per month | blank(court) | new | high
O63 | `O.55=4` | 3 | IV: installment frequency: monthly | blank(court) | new | high
O64 | `O.55=5` | 3 | IV: installment frequency: other | blank(court) | new | high
O65 | `O.66=1` | 3 | V: hour a.m. | blank(court) | new | high
O66 | `O.66=2` | 3 | V: hour p.m. | blank(court) | new | high
O67 | `O.44` | 3 | III denial reason line 1 | blank(court) | new | high
O68 | `O.45` | 3 | III denial reason line 2 | blank(court) | new | high
O69 | `O.46` | 3 | III denial reason line 3 | blank(court) | new | high
O70 | `O.47` | 3 | III denial reason line 4 | blank(court) | new | high
O71 | `O.52` | 3 | IV: beginning date (month, day) | blank(court) | new | high
O72 | `O.53` | 3 | IV: beginning year | blank(court) | new | high
O73 | `O.54` | 3 | IV: installment amount $ | blank(court) | new | high
O74 | `O.60` | 3 | IV: "other" frequency text | blank(court) | new | high
O75 | `O.61` | 3 | IV: granted until (month, day) | blank(court) | new | high
O76 | `O.62` | 3 | IV: granted until year | blank(court) | new | high
O77 | `O.63` | 3 | V: granted until (month, day) | blank(court) | new | high
O78 | `O.67` | 3 | Judge signing date (page 3) | blank(court) | new | high
O79 | `O.64` | 3 | V: granted until year | blank(court) | new | high
O80 | `O.68` | 3 | Judge signing date year | blank(court) | new | high
O81 | `O.65` | 3 | V: at the hour of | blank(court) | new | high
O82 | `O.Reset Form` | 4 | Reset Form button | blank (button) | new | high
O83 | `O.Print Form` | 4 | Print Form button | blank (button) | new | high
O84 | `O.70=1` | 4 | Clerk certificate: hand-delivered | blank(court) | new | high
O85 | `O.70=2` | 4 | Clerk certificate: mailed | blank(court) | new | high
O86 | `O.71` | 4 | Clerk certificate date | blank(court) | new | high
O87 | `O.72` | 4 | Clerk certificate year | blank(court) | new | high
O88 | `O.73` | 4 | Agencies ordered to expunge (line 1 of 5) | lines(F_Agencies ___ivn_187, item, [O88 ... O92]) when not OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...); constant("SEE ADDENDUM", when OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...)) in O88 and constant("INTENTIONALLY LEFT BLANK", when OVERFLOW.felony (F_Agencies length >= 250, ___ivn_4b31...)) in O89-O92; same constants as P55 | F_Agencies*t*182709/182710, See_Addendum*t*, Left_Blank*t* | medium
O89 | `O.74` | 4 | Agencies ordered to expunge (line 2 of 5) | as O88 | F_Agencies*t*182709/182710, See_Addendum*t*, Left_Blank*t* | medium
O90 | `O.75` | 4 | Agencies ordered to expunge (line 3 of 5) | as O88 | F_Agencies*t*182709/182710, See_Addendum*t*, Left_Blank*t* | medium
O91 | `O.76` | 4 | Agencies ordered to expunge (line 4 of 5) | as O88 | F_Agencies*t*182709/182710, See_Addendum*t*, Left_Blank*t* | medium
O92 | `O.77` | 4 | Agencies ordered to expunge (line 5 of 5) | as O88 | F_Agencies*t*182709/182710, See_Addendum*t*, Left_Blank*t* | medium
O93 | `O.78` | 4 | Agency certification date | blank(court) | new | high
O94 | `O.79` | 4 | Agency certification year | blank(court) | new | high

Notes on the table:
- Rows P32-P34, P35-P54, P55-P58 and O88-O92 lay one long answer over several one-line fields (`lines`): break at word boundaries, fill the lines in order, leave unused lines empty. Rows P35, P38, P41, P44, P47, P50 are the short "inline" first line printed right after the question text (widths 167, 78, 161, 84, 255, 184 pt).
- Items 1, 3, 4 and 5 on P page 1 have no widget: they are printed statements the applicant affirms by signing.
- O51-O54 are four widgets of the single field `1 Case Number`; one value fills all of them.
- Blank order-page rows are blank(court) because the form text makes them the judge's or clerk's findings, orders or certificates. Order caption, charges, dates and agencies repeat the application.
- 2 buttons per form (P69-P70, O82-O83) are not data fields.

## 2. Differences from the old output

Deduced from `FIELD-MAP.md`, the old `*.pdf.txt` samples and `mapping.ts`; the old template itself was not inspected beyond that.
- Checkbox groups: the old template had one author-made checkbox per ground per page (`F_Pardon is true*t*182745` etc.). The official forms use one radio-style group (field "27" on P, "28" on O) with on-states 1 to 5; the new rule ticks exactly one state. This is the reported "checkboxes not ticking" problem.
- County: the old output left the `3 County Dropdown` empty and printed `F_County` as a separate text overlay. Now the dropdown is chosen (P3, O2).
- Phone: the old output printed the whole number in one place. The official form has a separate area-code box (P8/O7) and a number box (P9/O8), so the answer is split.
- Lower-court case: the old template printed its own constant label "LOWER CT CASE NO." (also at the top of the first page and of the order). The official form already prints "CASE NO.:" next to P20/O19, so no label constant is used and the Lower_Ct_Label selector is dropped.
- `Personal_Information` (prior names, maiden name) was printed next to "VS." and `F_Addl_Info_case` (citation number) next to the address on the old output. The official forms have no place for either (section 3).
- Lawyer: the old template printed `?ATTORNEY?:` plus the lawyer's name/address/phone. The official application has no attorney field, so nothing is printed.
- Conditional discharge: the old template printed the constant "Or the successful discharge of a Conditionally Discharged Sentence" (`F_Cond_Discharge`). The official wording of item 5 does not contain it and we must not add text to the form, so it is dropped.
- Agencies: the old template had two lines per page and eight overflow constants (`See_Addendum*`, `Left_Blank*`) across both pages. The official application has four lines (P55-P58) and the order five (O88-O92); the overflow wording is spread over these (owner question 4).
- Victims and the section 7 answers were each one multi-line field in the old template; the official form splits them into 3 / 3 / 3 / 3 / 3 / 3 / 2 one-line widgets, so the text must be wrapped across the lines.
- Order grounds: the old order carried one box per ground, ticked from the same answers; the official order has one radio-style group B(1)-(4). Kept (pre-ticked) but flagged low confidence (owner question 2).
- The old page-3 order boxes were never ticked (known quirk in UNSAMPLED.md for the misdemeanor order). Here the whole findings/order/installment/certificate part of the order is intentionally blank(court).
- Signature date, notary and clerk areas are blank, as they were. Installment plan (P page 3) is new: the old template had no such request (owner question 1).

## 3. Answers with no place on the official form

- `Personal_Information` (`___ivn_12`, prior names/maiden name, asked at S02): no field.
- `F_Addl_Info_case` (`___ivn_78`, citation number or other identifying detail, S09): no field.
- Lawyer: `Attorney` (`___ivn_82`) and `Attorney_Name_Address_Phone` (`___ivn_196`): no attorney line on either form.
- `F_Cond_Disc` (`___ivn_359`, "conditionally discharged?"): only affects eligibility gating; item 5 of the application has no box or wording for it.
- `F_Conv_last_5` (`___ivn_243`), `F_Pend_Chg` (`___ivn_244`), `F_Finish_5_ago` (`___ivn_245`): eligibility gates for items 3, 4, 5 (printed, no boxes). The order's findings C(1)-(3) have no widgets either.
- `F_Class_D` (`___ivn_2f92a10573274b3487f1fb2626ff3dd6`), `F_Seven_Exclusions`, `F_multiple_not_seven_excl`, `F_On_List`, `F_Multiple_List_Felonies`, `F_Single_Incident`, `F_Lower_Court`: used only to choose a P27-P31 / O26-O30 state or to decide whether lower-court fields print; nothing is printed from them.
- Preview/progress checkboxes (`F_Petition_Progress_Charges`, `F_Progress_LowerCt__Charges`, `F_Progress_Agencies`, `F_Progess_Questions`, `F_Progress_Extra_Info`, `See_Sample`) and the feedback answers: not form content.
- Pardon copy ("a copy of which is attached", P item 2) and the eligibility certification the form says must be attached: the interview collects nothing for these; no widget.

## 4. Questions for the owner

All answered on 2026-12-30 (see "Decided 2026-12-30" above and `decisions/12-decisions-2026-12-30.md`); kept as asked.

1. Installment plan (AOC-496.3 page 3, "REQUEST FOR INSTALLMENT PLAN": box "The Defendant requests that the Court establish an installment plan...", amount in dollars, weekly / every other week / twice per month / monthly / other). The interview never asks whether the user wants to pay the $250 expungement fee in installments, so I assumed all of these stay blank for the user to complete by hand. Options: (a) leave blank; (b) add a screen asking yes/no, the amount and the frequency, and fill the boxes. (b) adds new interview text that needs your approval.
2. Order, AOC-496.4 page 1, "B. (Check only one)" boxes (1) to (4). These read "The Court FINDS", so the judge decides them, but the old output pre-ticked the matching box from the user's answers. I assumed pre-ticked, using the same rule as item 2 of the application. Options: (a) pre-tick as the old output did; (b) leave all four blank for the judge.
3. Long answers in item 7a to 7g of the application (page 2): each has room for roughly 200 to 250 characters (3 lines; 2 lines for 7g), but the interview allows up to 300 characters for 7b to 7g (250 for 7b, 160 for 7a). I assumed the full answer is written and the font shrinks to fit. Options: (a) shrink font; (b) cut the interview's character limits to what fits; (c) print as much as fits, which would cut off the user's text. The form itself says "Attach additional sheets, if needed."
4. Agencies list that is too long (item "LIST AGENCIES AND ADDRESSES HERE", application page 2 and the order's last page). When the answer is 250 characters or more, the old output printed "SEE ADDENDUM" and "INTENTIONALLY LEFT BLANK" in various lines. I assumed the first line says "SEE ADDENDUM" and the rest of the lines say "INTENTIONALLY LEFT BLANK", on both forms. The official forms have 4 lines (application) and 5 lines (order), about 400 to 500 characters in total, so the 250-character threshold may now be too low. Options: keep 250; raise it (say to the number of characters that fit); or fill the lines in a different pattern.
5. Order, first page: "Defendant's Birthdate" and "Defendant's SSN". The old output printed them on the order too, and I assumed the same. The order is a court document that may be copied to several agencies. Options: (a) print both on the order; (b) print them on the application only.
6. County box (top right of both forms). The interview asks "What County was the Court in?" as free text but the forms have a list of 120 counties. I assumed a typed answer is matched to the list ignoring capitals and a trailing word "County", and the box stays empty if there is no match. Options: (a) as assumed; (b) change the interview question to a list of counties (needs approval).
7. Item 2 of the application, "(1)(d)" boxes, for someone with several listed felonies that did not arise from one incident (answers: "all convictions on the list" Yes, "more than one conviction" Yes, "series from a single incident" No). The old output ticked "the offenses are multiple eligible offenses under KRS 431.073(1)(d)" and the interview then asks the item 7 questions. I kept that. Is this right, or should such users get a different box?

