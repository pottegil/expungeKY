# Kentucky Create-a-Petition App — variables

Afterpattern stores answers in variables with machine names (`___ivn_N`). The app's own `display_map` gives the author's human-readable name. Shortcut conditions (`___shortcut_*`) are expressions over these variables.

| variable | author's name | type | screen | label (truncated) |
|---|---|---|---|---|
| `___ivn_4` | Full_Name | text | S02 | Your Full Name |
| `___ivn_5` | Street_Address | text | S02 | Your Street Address |
| `___ivn_6` | City__State__Zip_Code | text | S02 | Your City, State, Zip Code |
| `___ivn_7` | Phone_Number | text | S02 | Your Phone Number |
| `___ivn_8` | DOB | text | S02 | Your Date of Birth. **Note** - If you feel uncomfortable entering your |
| `___ivn_9` | SSN | text | S02 | Your Social Security Number. **Note** - If you feel uncomfortable ente |
| `___ivn_12` | Personal_Information | text | S02 | Any additional Information that would be helpful in identifying you (f |
| `___ivn_13` |  | note | S02 | Although you will be able to return to these questions by using the "B |
| `___ivn_82` | Attorney is true | yesnoradio | S03 | Do you have a lawyer? |
| `___ivn_196` | Attorney_Name_Address_Phone | text | S03 | What is your lawyer's name, Address and phone number? |
| `___ivn_599` | See_Sample | checkboxes | S03 | If you woulld like to see your information on a sample petition Click  |
| `___ivn_620` | Skip_to_Charges | checkboxes | S04 |  |
| `___ivn_604` | Get Sample_Petition is true | acknowledgement | S05 |  |
| `___ivn_16` | Type_of_Expungement | radio | S07 | **Choose one type of case** |
| `___ivn_255` |  | note | S07 | **ADDITIONAL BACKGROUND**: If you have worked with expungements in the |
| `___ivn_3b4c0e0a309d4615948f083f54bea872` |  | note | S07 | **Additional Background** If you have worked with expungements in the  |
| `___ivn_588` | variable 35 is true | acknowledgement | S08 |  |
| `___ivn_476` | F_Court | radio | S09 | What **Court** was your case in**?** This should be "Circuit." |
| `___ivn_f89f5f8d292142abbbb50783e0df88d8` |  | note | S09 | DOUBLE CHECK YOUR ANSWER. IF YOU HAVE A FELONY CONVICTION IT HAD TO HA |
| `___ivn_22` | F_Case_Number | text | S09 | What is the Court **Case Number**? This Number should take the form 00 |
| `___ivn_33` | F_County | text | S09 | What **County** was the Court in? |
| `___ivn_34` | F_Division | text | S09 | What **Division** was the Court? Leave Blank if you do not know. |
| `___ivn_35` | F_Jail_ID | text | S09 | What was your **Jail ID** number? Leave blank if you do not know. |
| `___ivn_36` | F_Arrest_Date | text | S09 | What was your **arrest or violation date**? Leave blank if you do not  |
| `___ivn_78` | F_Addl_Info_case | text | S09 | List any **additional Information** that would be helpful in identifyi |
| `___ivn_485` | NC_Court | radio | S10 | **What Court was the case in?** All Ciruit Court Case numbers are styl |
| `___ivn_121` | NC_Case_No | text | S10 | What is the **Case Numbe**r? |
| `___ivn_123` | NC_County | text | S10 | What **County** was the Court in? |
| `___ivn_124` | NC_Division | text | S10 | What **Division** of the Court was the Case in? Leave blank if you do  |
| `___ivn_139` | NC_Arrest_Date | text | S10 | What was the Defendant's **arrest/violation Date**?Leave blank if you  |
| `___ivn_138` | NC_jail_ID | text | S10 | What was the Defendant's **Jail ID number**? Leave blsnk if you do not |
| `___ivn_131` | NC_Addition_Info | text | S10 | Is there any other information that would help identify the Defendant' |
| `___ivn_662` | NC_Petition_Progress_Case | checkboxes | S10 |  |
| `___ivn_435` |  | note | S10 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_479` | M_Court | radio | S11 | **What Court was the case in?** Most Misdemeanor cases start and end i |
| `___ivn_87` | M_Case_Number | text | S11 | What is the Court **Case Number**? |
| `___ivn_89` | M_County | text | S11 | What **County** was the Court in? |
| `___ivn_90` | M_Division | text | S11 | What **Division** was the Court? Leave blank if you do not know. |
| `___ivn_92` | M_Arrest_Date | text | S11 | What was your **arrest or violation date**? Leave blank if you do not  |
| `___ivn_91` | M_Jail_ID | text | S11 | What was your **jail ID number**? Leave blank if you do not know. |
| `___ivn_404` | M_Addl_Case_Info | text | S11 | Any additional Information that would be helpful in identifying your c |
| `___ivn_429` |  | note | S11 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_645` | M_Petition_Progress_Ct | checkboxes | S11 |  |
| `___ivn_590` | variable 36 is true | acknowledgement | S12 |  |
| `___ivn_506` | F_Charge_1 | text | S13 | What is the first charge |
| `___ivn_507` | F_Charge_2 | text | S13 | List additional convictions or charges, if any, in this case. List mis |
| `___ivn_508` | F_Charge_3 | text | S13 | List other Charges, if any |
| `___ivn_509` | F_Charge_4 | text | S13 | List additional Charges, if any |
| `___ivn_510` | F_Charge_5 | text | S13 | List additional Charges, if any. |
| `___ivn_511` | F_Charge_6 | text | S13 | List additional Charges, if any |
| `___ivn_512` | F_Victims | area | S13 | List the names and addresse of all victims of the crimes listed above  |
| `___ivn_622` | F_Petition_Progress_Charges | checkboxes | S13 |  |
| `___ivn_521` | NC_Charge_1 | text | S14 | What was the first charge? |
| `___ivn_522` | NC_Charge_2 | text | S14 | If there was more than one charge, list the others below. |
| `___ivn_523` | NC_Charge_3 | text | S14 | Additional charges, if any. |
| `___ivn_524` | NC_Charge_4 | text | S14 | Additional charges, if any. |
| `___ivn_525` | NC_Charge_5 | text | S14 | Additional charges, if any. |
| `___ivn_526` | NC_Charge_6 | text | S14 | Additional charges, if any. |
| `___ivn_666` | NC_Progress_Charges | checkboxes | S14 |  |
| `___ivn_665` | variable 23 is true | acknowledgement | S15 |  |
| `___ivn_514` | M_Charge_1 | text | S16 | What was the first charge. |
| `___ivn_515` | M_Charge_2 | text | S16 | List additional convictions or charges, if any, in this case. List mis |
| `___ivn_516` | M_Charge_3 | text | S16 | Other Charges, if any. |
| `___ivn_517` | M_Charge_4 | text | S16 | Other Charges, if any. |
| `___ivn_518` | M_Charge_5 | text | S16 | Other Charges, if any. |
| `___ivn_519` | M_Charge_6 | text | S16 | Other Charges, if any. |
| `___ivn_649` | M_Progress_Petiton_Charges | checkboxes | S16 |  |
| `___ivn_648` | variable 45 is true | acknowledgement | S17 |  |
| `___ivn_594` | variable 39 is true | acknowledgement | S18 |  |
| `___ivn_44` | F_Lower_Court | radio | S19 | Were there lower court proceedings connected with your felony convicti |
| `___ivn_625` | variable 5 is true | acknowledgement | S20 |  |
| `___ivn_e99c07d2e8c44e16ba8128c1f0299462` | NC_In_other_Court? | checkboxes | S21 | Click below if your case ever in another court? |
| `___ivn_669` | variable 50 is true | acknowledgement | S22 |  |
| `___ivn_03fc832455924db4934045bd6360546c` | M_Was_in_Other Court is true | yesnoradio | S23 | Was your case ever in another court? |
| `___ivn_652` | variable 46 is true | acknowledgement | S24 |  |
| `___ivn_48` | F_Lower_Ct_Case_No | text | S25 | What was the case Number |
| `___ivn_49` | F_Lower_CT_Charge_1 | text | S25 | List all charges in the District Court. Leave blanks after you have li |
| `___ivn_50` | F_Lower_CT_Charge_2 | text | S25 | Other Charges, if any. |
| `___ivn_51` | F_Lower_CT_Charge_3 | text | S25 | Other Charges, if any. |
| `___ivn_52` | F_Lower_CT_Charge_4 | text | S25 | Other Charges, if any. |
| `___ivn_53` | F_Lower_CT_Charge_5 | text | S25 | Other Charges, if any. |
| `___ivn_54` | F_Lower_CT_Charge_6 | text | S25 | Other Charges, if any. |
| `___ivn_626` | F_Progress_LowerCt__Charges | checkboxes | S25 |  |
| `___ivn_6b93e2174bce45228f9318483dc47f7d` | F_Pardon is true | yesnoradio | S26 | Have you received a pardon from the Governor? |
| `___ivn_261` | NC_Type_of_Resolution | radio | S27 | Exactly how did your case end? |
| `___ivn_436` |  | note | S27 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_f4799555b27345bab116f370d633f583` | NC_other_Ct_Case_No | text | S28 | What was the case number |
| `___ivn_1d5b6d05b44740bb837be4cef48f6491` | NC_Other_Chg_1 | text | S28 | What was your first charge. |
| `___ivn_cec33f8f3cb149c4a9f2501bcd7a5c45` | NC_Other_Chg_2 | text | S28 | List any additional charges. Leave blank when you have no more charges |
| `___ivn_01f2aded016f46e18f229ce85b85b8b3` | NC_Other_Chg_3 | text | S28 | List any additional charges. Leave blank when you have no more charges |
| `___ivn_a6a45f1cff7f46368ec98a4837378b7b` | NC_Other_Chg_4 | text | S28 | List any additional charges. Leave blank when you have no more charges |
| `___ivn_25b47dcf5a454101adf6e2df0b223b87` | NC_Other_Chg_5 | text | S28 | List any additional charges. Leave blank when you have no more charges |
| `___ivn_7adeeddbc8534344adddf1da3b83bbb8` | NC_Other_Chg_6 | text | S28 | List any additional charges. Leave blank when you have no more charges |
| `___ivn_44b6b605596c4bd085d0c43044d364ec` | NC_Other_Chg_See_Pet | checkboxes | S28 | If you would like to see your petition click below. |
| `___ivn_006448ae648a46bdbc5f773d7cdaea7f` | M_Other_Ct_No | text | S29 | What was the case number in that court? |
| `___ivn_c911ee02232d47759a98590e30994495` | M_Other_Ct_Chg_1 | text | S29 | What was the first charge? |
| `___ivn_3272eae1d952489caf2eabf8c9008992` | M_Other_Ct_Chg_2 | text | S29 | List additional charges, if any. |
| `___ivn_83782672a3354be78ffa464078640b24` | M_Other_Ct_Chg_3 | text | S29 | List additional charges, if any. |
| `___ivn_f01d63376f934432993741d460d1926f` | M_Other_Ct_Chg_4 | text | S29 | List additional charges, if any. |
| `___ivn_10096f8cd4a04163a6ae9026e79a895f` | M_Other_Ct_Chg_5 | text | S29 | List additional charges, if any. |
| `___ivn_3cff06ec0ef54b43a1fc8675055f96de` | M_Other_Ct_Chg_6 | text | S29 | List additional charges, if any. |
| `___ivn_3fa97b591b7b4c78adb46a9279a653b8` | M_Other_Ct_Progress | checkboxes | S29 |  |
| `___ivn_0da54d407f154b7b8f11e81688419267` | M_CD'd_? is true | yesnoradio | S30 | Was your sentence conidtionally discharged? |
| `___ivn_629` | variable 7 is true | acknowledgement | S31 |  |
| `___ivn_187` | F_Agencies | area | S32 | Agencies |
| `___ivn_5570f269dc4f484597840af7c870e19e` |  | note | S32 | **NOTICE**: The form may not easily handle more than 300 characters. Y |
| `___ivn_426` |  | note | S32 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_634` | F_Progress_Agencies | checkboxes | S32 |  |
| `___ivn_915b42cf0a2c450d966b936d8beb6028` | F_On_List is true | yesnoradio | S33 | Are all of your felony convictions on this list? |
| `___ivn_550` | NC_A_After_7_14? | radio | S34 | Was your acquittal after July 14, 2020? |
| `___ivn_464` | NC_DM_Plea_Deal? | radio | S35 | Was that case dismissed in return for you pleading guilty to another c |
| `___ivn_468` |  | note | S35 | You cannot expunge this charge until the other charge is eligible to b |
| `___ivn_469` |  | note | S35 | If you want to make a suggestion or report a glitch click [HERE ](mail |
| `___ivn_292` | NC_GJ_6_Mo_Ago? is true | yesnoradio | S36 | Was your case referred to the Grand Jury more than 6 months ago? |
| `___ivn_313` |  | note | S36 | You must wait until the 6 months have passed. |
| `___ivn_bd64dd2caa514d58b5b175425be634a6` | variable 30 is true | acknowledgement | S37 |  |
| `___ivn_863b822cc48947b7b0df84fdcf638100` | variable 55 is true | acknowledgement | S38 |  |
| `___ivn_495e78b6affc4c6dacd13da7c8e8df25` | variable 54 is true | acknowledgement | S39 |  |
| `___ivn_84e8094d2a09472282cfddb78b704341` | M_Void&Sael is true | yesnoradio | S40 | Was you conviction voided and sealed? |
| `___ivn_1254603fb4094071bf8bba6f3cb1d710` | M_V&S_Statute | radio | S40 | What statute was used to Void and Seal you conviction? |
| `___ivn_359` | F_Cond_Disc is true | yesnoradio | S41 | Was your sentence "conditionally discharged"? |
| `___ivn_243` | F_Conv_last_5 is true | yesnoradio | S41 | Have you been convicted of a felony or a misdemeanor in the past five  |
| `___ivn_246` |  | note | S41 | You are **not** eligible to expunge a felony or a misdemeanor convicti |
| `___ivn_244` | F_Pend_Chg is true | yesnoradio | S41 | Do you have any pending felony or misdemeanor charges? |
| `___ivn_247` |  | note | S41 | You are **not** eligible for an expungement. You must wait until your  |
| `___ivn_245` | F_Finish_5_ago is true | yesnoradio | S41 | Did you complete your sentence, successfully complete your probation o |
| `___ivn_248` |  | note | S41 | Your are **not** eligibe for an expungement. You must wait until the 5 |
| `___ivn_427` |  | note | S41 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_638` | F_Progess_Questions | checkboxes | S41 |  |
| `___ivn_637` | variable 34 is true | acknowledgement | S42 |  |
| `___ivn_f7fcab5351fb47c2afed1d1f06631d55` | F_Multiple_List_Felonies is true | yesnoradio | S43 | Do you want to expunge more than one felony conviction in this case? |
| `___ivn_2f92a10573274b3487f1fb2626ff3dd6` | F_Class_D is true | yesnoradio | S44 | Is your conviction a clas D felony? |
| `___ivn_811c10b3b4d945b2a73ea4a9e7d16c11` |  | note | S44 | You are not entitled to an exungement. Unless you have a pardon from t |
| `___ivn_540` | NC_A_After_Stop? | radio | S45 | Do you wish to stop this app and check to see if your case has been, o |
| `___ivn_170` | NC_Agencies | area | S46 |  |
| `___ivn_bb57802729de4ec3b6a4571edceb1475` |  | note | S46 | **NOTICE**: The form may not easily handle more than 300 characters. Y |
| `___ivn_448` |  | note | S46 | If you want to make a suggestion or report a glitch click [HERE ](mail |
| `___ivn_670` | NC_Progress_Agencies | checkboxes | S46 |  |
| `___ivn_532` | NC_DWP_AFTER_7_17 | radio | S48 | Was your Dismissal with prejudice after July 14, 2020? |
| `___ivn_284` | NC_DWOP_F_or_M? | radio | S49 | What type of case did you have? |
| `___ivn_158` | M_Victims | area | S50 | List name and addresses of any victims: |
| `___ivn_159` | M_Relevant_Information | area | S50 | List name and addresses of persons with relevant information: |
| `___ivn_432` |  | note | S50 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_2f1a61ebbf144312b1fddd48772e8805` | M_Finis_Sent_5Yrs is true | yesnoradio | S51 | Did you you finish your sentence or probation (or conditional discharg |
| `___ivn_7052173bd7db4d5ab3661fab38ec27e4` |  | note | S51 | Your case is not yet eligible for expungement. You must wait until the |
| `___ivn_644` | variable 37 is true | acknowledgement | S52 |  |
| `___ivn_189` | F_Get_Petition is true | acknowledgement | S53 |  |
| `___ivn_428` |  | note | S53 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_90add5f3c252404f9e36ed6f2559b694` | F_Single_Incident is true | yesnoradio | S54 | Are your convictions a series arising from a single incident? |
| `___ivn_9c2571ce23034a7496248a6b421c7687` | F_Seven_Exclusions is true | yesnoradio | S55 | Does your cconviction have any of the above features? |
| `___ivn_87f02fc3604045278142c106230f3117` |  | note | S55 | Your conviction is not eoigible for an expungement. |
| `___ivn_274` | NC_A_60_D is true | yesnoradio | S56 | Have 60 days passed since your acquittal? |
| `___ivn_304` |  | note | S56 | You must wait until the 60 days have passed. |
| `___ivn_30` | NC_Download_NC_Pet is true | acknowledgement | S57 |  |
| `___ivn_673` | variable 51 is true | acknowledgement | S58 |  |
| `___ivn_201` | ReDocket is true | yesnoradio | S59 | Are any of your cases in Jefferson County District Court? |
| `___ivn_449` |  | note | S59 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_528` | NC_DWP_After_Stop? | radio | S60 | Do you wish to stop this app and check to see if your case has been ex |
| `___ivn_548` | NC_Pend charge? is true | yesnoradio | S61 | Are there any pending charges or further proceedings in your case? |
| `___ivn_549` |  | note | S61 | Your case is not eligible for expungement. Your case must be completel |
| `___ivn_288` | NC_DWOP_F_3_Yr? is true | yesnoradio | S62 | Was your case dismissed more than 3 years ago? |
| `___ivn_306` |  | note | S62 | You need to wait until the 3 years have passed. |
| `___ivn_290` | NC_DWOP_M_1 is true | yesnoradio | S63 | Was your case dismissed more than 1 year ago? |
| `___ivn_312` |  | note | S63 | You must wait until the year has passed. |
| `___ivn_168` | M_Agencies | area | S64 |  |
| `___ivn_319a5cb459b64317b550bf4571869be4` |  | note | S64 | **NOTICE**: The form may not easily handle more than 300 characters. Y |
| `___ivn_433` |  | note | S64 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_653` | M_Petition_Progress_Agencies | checkboxes | S64 |  |
| `___ivn_68` | F_Rehab_in_Prison | area | S65 | Did you complete any rehabilitative activities/programs in prison? Thi |
| `___ivn_69` | F_Rehab_Out | area | S65 | Since your release have you participated in any rehabilitative activit |
| `___ivn_70` | F_You_Have_Changed | area | S65 | How have you changed since being convicted or released (if incarcerate |
| `___ivn_71` | F_Law_Abiding | area | S65 | Give examples of how you have been living a law-abiding life since bei |
| `___ivn_72` | F_Impact | area | S65 | What impact has a felony conviction had on your life? |
| `___ivn_73` | F_difference | area | S65 | If expungement is granted, how will this make a difference in your lif |
| `___ivn_74` | F_Add_Info_for_Judge | area | S65 | Is there anything else you would like the Court to know as it consider |
| `___ivn_424` |  | note | S65 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_630` | F_Progress_Extra_Info | checkboxes | S65 |  |
| `___ivn_213d4131ff86483991249b62e878f217` | F_multiple_not_seven_excl is true | yesnoradio | S66 | Do you want to expunge more than one felony conviction in this case? |
| `___ivn_206` | Redocket_Display is true | acknowledgement | S67 |  |
| `___ivn_406` | IFP is true | yesnoradio | S68 | Do you want a Motion to Proceed In Forma Pauperus? |
| `___ivn_450` |  | note | S68 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_298` | NC_DWP_60D | radio | S69 | Have 60 days passed since your case was dismissed with prejudice? |
| `___ivn_305` |  | note | S69 | You must wait until the 60 days have passed. |
| `___ivn_445` |  | note | S69 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_368` | M_Sex_Off is true | yesnoradio | S70 | Was your offense a sex offense or an offense committed against a child |
| `___ivn_374` |  | note | S70 | Your conviction (being a sex offense or an offense committed against a |
| `___ivn_369` | M_5yr is true | yesnoradio | S70 | Have you been convicted of a felony or a misdemeanor in the past five  |
| `___ivn_375` |  | note | S70 | You are not eligible. You must wait until you have been clean for five |
| `___ivn_370` | M_Enhanc is true | yesnoradio | S70 | Is the offense one that is subject to an enhanced penalty if there is  |
| `___ivn_376` | M_Enhanc_Pass is true | yesnoradio | S70 | Has the time for such enhancement passed? |
| `___ivn_377` |  | note | S70 | You are not eligible. You must wait until the enhancement period has p |
| `___ivn_372` | M_Pend_Chg is true | yesnoradio | S70 | Do you have any pending or anticipated Felony or Misdemeanor charges? |
| `___ivn_378` |  | note | S70 | You are not eligible. You must wait until your pending charges are res |
| `___ivn_434` |  | note | S70 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_656` | variable 49 is true | acknowledgement | S71 |  |
| `___ivn_633` | variable 10 is true | acknowledgement | S72 |  |
| `___ivn_408` | variable 1 is true | acknowledgement | S73 |  |
| `___ivn_216` | Filing_Pet is true | acknowledgement | S74 |  |
| `___ivn_451` |  | note | S74 | If you want to make a suggestion or report a glitch click [HERE](mailt |
| `___ivn_28` | M_download_Misd_Pet is true | acknowledgement | S75 |  |
| `___ivn_226` | Will_leave_feedback is true | yesnoradio | S76 | Will you supply feedback? |
| `___ivn_240` | Feedback | area | S76 | Type your feedback here: |
| `___ivn_241` | User_Email | text | S76 | Your email (optional) |
| `___ivn_ef7d1b14a9f24faaa1e955cf4d7dcff0` |  | note | S77 | Thanks for your feedback |
| `___ivn_b1c0994cfa3449cc95c3724816845a88` |  | note | S77 | To exit the app close your browser window. |

## Shortcut condition definitions

| shortcut | meaning |
|---|---|
| `___ivn_0b134cdb348b47b194385e3b3788b940` | (`___ivn_550` (NC_A_After_7_14?) == "No") OR (`___ivn_540` (NC_A_After_Stop?) == "No") |
| `___ivn_199fb86d105a4dbea7a7e1286dc7f00d` |  |
| `___ivn_233` |  |
| `___ivn_239` |  |
| `___ivn_3232bacad48e4527ad8ed6f3a40e7517` | (NOT `___ivn_90add5f3c252404f9e36ed6f2559b694` (F_Single_Incident is true)) is truthy OR (NOT `___ivn_9c2571ce23034a7496248a6b421c7687` (F_Seven_Exclusions is true)) AND `___ivn_213d4131ff86483991249b62e878f217` (F_multiple_not_seven_excl is true) |
| `___ivn_361` |  |
| `___ivn_380` |  |
| `___ivn_48f27ac9576245d6abb08e7e955148c2` |  |
| `___ivn_4b31c9195fd84cb8919ad38d0c7768a1` | `___ivn_187` (F_Agencies) string_length  NUMBER_GREATER_OR_EQUAL 250 is truthy |
| `___ivn_667ab8db22ce4f758d2b89eb42e5c759` |  |
| `___ivn_aa66626cbe8940e4bb24be3dc15133be` | `___ivn_170` (NC_Agencies) string_length  NUMBER_GREATER_OR_EQUAL 250 is truthy |
| `___ivn_b939362f13f54e159d1bc6e04f98afcb` | `___ivn_168` (M_Agencies) string_length  NUMBER_GREATER_OR_EQUAL 250 is truthy |
| `___ivn_dfac70735eed47c0aebba440c59fb7e4` | (NOT `___ivn_9c2571ce23034a7496248a6b421c7687` (F_Seven_Exclusions is true)) AND (NOT `___ivn_213d4131ff86483991249b62e878f217` (F_multiple_not_seven_excl is true)) |
| `___ivn_e1c428cf59354fa98923d6b0141429ba` | (`___ivn_532` (NC_DWP_AFTER_7_17) == "No") OR (`___ivn_298` (NC_DWP_60D) == "Yes") |
| `___shortcut_03fc832455924db4934045bd6360546c_false` | NOT `___ivn_03fc832455924db4934045bd6360546c` (M_Was_in_Other Court is true) |
| `___shortcut_0b134cdb348b47b194385e3b3788b940_false` | NOT `___ivn_0b134cdb348b47b194385e3b3788b940` (NC_A_60D_T is true) |
| `___shortcut_0da54d407f154b7b8f11e81688419267_false` | NOT `___ivn_0da54d407f154b7b8f11e81688419267` (M_CD'd_? is true) |
| `___shortcut_17_choice` | `___ivn_16` (Type_of_Expungement) == "Felony" |
| `___shortcut_189_false` | NOT `___ivn_189` (F_Get_Petition is true) |
| `___shortcut_1f680741fb0943e7af7c4e9bebb8c3bb_false` | `___ivn_3fa97b591b7b4c78adb46a9279a653b8` (M_Other_Ct_Progress) does NOT have checked box "yes" |
| `___shortcut_1f680741fb0943e7af7c4e9bebb8c3bb_true_checkbox_choice` | `___ivn_3fa97b591b7b4c78adb46a9279a653b8` (M_Other_Ct_Progress) has checked box "yes" |
| `___shortcut_201_false` | NOT `___ivn_201` (ReDocket is true) |
| `___shortcut_206_false` | NOT `___ivn_206` (Redocket_Display is true) |
| `___shortcut_20_choice` | `___ivn_16` (Type_of_Expungement) == "Misdemeanor" |
| `___shortcut_213d4131ff86483991249b62e878f217_false` | NOT `___ivn_213d4131ff86483991249b62e878f217` (F_multiple_not_seven_excl is true) |
| `___shortcut_216_false` | NOT `___ivn_216` (Filing_Pet is true) |
| `___shortcut_21_choice` | `___ivn_16` (Type_of_Expungement) == "Non Conviction" |
| `___shortcut_226_false` | NOT `___ivn_226` (Will_leave_feedback is true) |
| `___shortcut_243_false` | NOT `___ivn_243` (F_Conv_last_5 is true) |
| `___shortcut_244_false` | NOT `___ivn_244` (F_Pend_Chg is true) |
| `___shortcut_245_false` | NOT `___ivn_245` (F_Finish_5_ago is true) |
| `___shortcut_262_choice` | `___ivn_261` (NC_Type_of_Resolution) == "Acquittal" |
| `___shortcut_263_choice` | `___ivn_261` (NC_Type_of_Resolution) == "DWP" |
| `___shortcut_264_choice` | `___ivn_261` (NC_Type_of_Resolution) == "DWOP" |
| `___shortcut_265_choice` | `___ivn_261` (NC_Type_of_Resolution) == "Ref_GJ" |
| `___shortcut_274_false` | NOT `___ivn_274` (NC_A_60_D is true) |
| `___shortcut_285_choice` | `___ivn_284` (NC_DWOP_F_or_M?) == "Felony" |
| `___shortcut_286_choice` | `___ivn_284` (NC_DWOP_F_or_M?) == "Misdemeanor" |
| `___shortcut_288_false` | NOT `___ivn_288` (NC_DWOP_F_3_Yr? is true) |
| `___shortcut_28_false` | NOT `___ivn_28` (M_download_Misd_Pet is true) |
| `___shortcut_290_false` | NOT `___ivn_290` (NC_DWOP_M_1 is true) |
| `___shortcut_292_false` | NOT `___ivn_292` (NC_GJ_6_Mo_Ago? is true) |
| `___shortcut_299_choice` | `___ivn_298` (NC_DWP_60D) == "Yes" |
| `___shortcut_2f1a61ebbf144312b1fddd48772e8805_false` | NOT `___ivn_2f1a61ebbf144312b1fddd48772e8805` (M_Finis_Sent_5Yrs is true) |
| `___shortcut_2f92a10573274b3487f1fb2626ff3dd6_false` | NOT `___ivn_2f92a10573274b3487f1fb2626ff3dd6` (F_Class_D is true) |
| `___shortcut_300_choice` | `___ivn_298` (NC_DWP_60D) == "No" |
| `___shortcut_30_false` | NOT `___ivn_30` (NC_Download_NC_Pet is true) |
| `___shortcut_3232bacad48e4527ad8ed6f3a40e7517_false` | NOT `___ivn_3232bacad48e4527ad8ed6f3a40e7517` (F_Multiple_(1)(d) is true) |
| `___shortcut_359_false` | NOT `___ivn_359` (F_Cond_Disc is true) |
| `___shortcut_368_false` | NOT `___ivn_368` (M_Sex_Off is true) |
| `___shortcut_369_false` | NOT `___ivn_369` (M_5yr is true) |
| `___shortcut_370_false` | NOT `___ivn_370` (M_Enhanc is true) |
| `___shortcut_372_false` | NOT `___ivn_372` (M_Pend_Chg is true) |
| `___shortcut_376_false` | NOT `___ivn_376` (M_Enhanc_Pass is true) |
| `___shortcut_406_false` | NOT `___ivn_406` (IFP is true) |
| `___shortcut_408_false` | NOT `___ivn_408` (variable 1 is true) |
| `___shortcut_45_choice` | `___ivn_44` (F_Lower_Court) == "F Lower Court Yes" |
| `___shortcut_46_choice` | `___ivn_44` (F_Lower_Court) == "F Lower Court NO" |
| `___shortcut_470_choice` | `___ivn_464` (NC_DM_Plea_Deal?) == "Yes" |
| `___shortcut_472_choice` | `___ivn_464` (NC_DM_Plea_Deal?) == "No." |
| `___shortcut_477_choice` | `___ivn_476` (F_Court) == "CIRCUIT" |
| `___shortcut_478_choice` | `___ivn_476` (F_Court) == "DISTRICT" |
| `___shortcut_480_choice` | `___ivn_479` (M_Court) == "CIRCUIT" |
| `___shortcut_481_choice` | `___ivn_479` (M_Court) == "DISTRICT" |
| `___shortcut_486_choice` | `___ivn_485` (NC_Court) == "DISTRICT" |
| `___shortcut_487_choice` | `___ivn_485` (NC_Court) == "CIRCUIT" |
| `___shortcut_495e78b6affc4c6dacd13da7c8e8df25_false` | NOT `___ivn_495e78b6affc4c6dacd13da7c8e8df25` (variable 54 is true) |
| `___shortcut_4b31c9195fd84cb8919ad38d0c7768a1_false` | NOT `___ivn_4b31c9195fd84cb8919ad38d0c7768a1` (F_Agencies_O overflow is true) |
| `___shortcut_500b99ca8cd6419fb68173a9e5cdd046_false` | `___ivn_44b6b605596c4bd085d0c43044d364ec` (NC_Other_Chg_See_Pet) does NOT have checked box "yes" |
| `___shortcut_500b99ca8cd6419fb68173a9e5cdd046_true_checkbox_choice` | `___ivn_44b6b605596c4bd085d0c43044d364ec` (NC_Other_Chg_See_Pet) has checked box "yes" |
| `___shortcut_529_choice` | `___ivn_528` (NC_DWP_After_Stop?) == "Yes" |
| `___shortcut_530_choice` | `___ivn_528` (NC_DWP_After_Stop?) == "No" |
| `___shortcut_533_choice` | `___ivn_532` (NC_DWP_AFTER_7_17) == "Yes" |
| `___shortcut_534_choice` | `___ivn_532` (NC_DWP_AFTER_7_17) == "No" |
| `___shortcut_541_choice` | `___ivn_540` (NC_A_After_Stop?) == "Yes" |
| `___shortcut_542_choice` | `___ivn_540` (NC_A_After_Stop?) == "No" |
| `___shortcut_548_false` | NOT `___ivn_548` (NC_Pend charge? is true) |
| `___shortcut_551_choice` | `___ivn_550` (NC_A_After_7_14?) == "Yes" |
| `___shortcut_552_choice` | `___ivn_550` (NC_A_After_7_14?) == "No" |
| `___shortcut_588_false` | NOT `___ivn_588` (variable 35 is true) |
| `___shortcut_590_false` | NOT `___ivn_590` (variable 36 is true) |
| `___shortcut_594_false` | NOT `___ivn_594` (variable 39 is true) |
| `___shortcut_600_false` | `___ivn_599` (See_Sample) does NOT have checked box "Yes" |
| `___shortcut_600_true_checkbox_choice` | `___ivn_599` (See_Sample) has checked box "Yes" |
| `___shortcut_604_false` | NOT `___ivn_604` (Get Sample_Petition is true) |
| `___shortcut_621_false` | `___ivn_620` (Skip_to_Charges) does NOT have checked box "Yes" |
| `___shortcut_621_true_checkbox_choice` | `___ivn_620` (Skip_to_Charges) has checked box "Yes" |
| `___shortcut_623_false` | `___ivn_622` (F_Petition_Progress_Charges) does NOT have checked box "Yes." |
| `___shortcut_623_true_checkbox_choice` | `___ivn_622` (F_Petition_Progress_Charges) has checked box "Yes." |
| `___shortcut_625_false` | NOT `___ivn_625` (variable 5 is true) |
| `___shortcut_627_false` | `___ivn_626` (F_Progress_LowerCt__Charges) does NOT have checked box "Yes" |
| `___shortcut_627_true_checkbox_choice` | `___ivn_626` (F_Progress_LowerCt__Charges) has checked box "Yes" |
| `___shortcut_629_false` | NOT `___ivn_629` (variable 7 is true) |
| `___shortcut_631_false` | `___ivn_630` (F_Progress_Extra_Info) does NOT have checked box "Yes" |
| `___shortcut_631_true_checkbox_choice` | `___ivn_630` (F_Progress_Extra_Info) has checked box "Yes" |
| `___shortcut_633_false` | NOT `___ivn_633` (variable 10 is true) |
| `___shortcut_635_false` | `___ivn_634` (F_Progress_Agencies) does NOT have checked box "Yes." |
| `___shortcut_635_true_checkbox_choice` | `___ivn_634` (F_Progress_Agencies) has checked box "Yes." |
| `___shortcut_637_false` | NOT `___ivn_637` (variable 34 is true) |
| `___shortcut_639_false` | `___ivn_638` (F_Progess_Questions) does NOT have checked box "Yes" |
| `___shortcut_639_true_checkbox_choice` | `___ivn_638` (F_Progess_Questions) has checked box "Yes" |
| `___shortcut_644_false` | NOT `___ivn_644` (variable 37 is true) |
| `___shortcut_646_false` | `___ivn_645` (M_Petition_Progress_Ct) does NOT have checked box "Yes" |
| `___shortcut_646_true_checkbox_choice` | `___ivn_645` (M_Petition_Progress_Ct) has checked box "Yes" |
| `___shortcut_648_false` | NOT `___ivn_648` (variable 45 is true) |
| `___shortcut_650_false` | `___ivn_649` (M_Progress_Petiton_Charges) does NOT have checked box "Yes" |
| `___shortcut_650_true_checkbox_choice` | `___ivn_649` (M_Progress_Petiton_Charges) has checked box "Yes" |
| `___shortcut_652_false` | NOT `___ivn_652` (variable 46 is true) |
| `___shortcut_654_false` | `___ivn_653` (M_Petition_Progress_Agencies) does NOT have checked box "Yes" |
| `___shortcut_654_true_checkbox_choice` | `___ivn_653` (M_Petition_Progress_Agencies) has checked box "Yes" |
| `___shortcut_656_false` | NOT `___ivn_656` (variable 49 is true) |
| `___shortcut_663_false` | `___ivn_662` (NC_Petition_Progress_Case) does NOT have checked box "Yes" |
| `___shortcut_663_true_checkbox_choice` | `___ivn_662` (NC_Petition_Progress_Case) has checked box "Yes" |
| `___shortcut_665_false` | NOT `___ivn_665` (variable 23 is true) |
| `___shortcut_667_false` | `___ivn_666` (NC_Progress_Charges) does NOT have checked box "Yes" |
| `___shortcut_667_true_checkbox_choice` | `___ivn_666` (NC_Progress_Charges) has checked box "Yes" |
| `___shortcut_669_false` | NOT `___ivn_669` (variable 50 is true) |
| `___shortcut_671_false` | `___ivn_670` (NC_Progress_Agencies) does NOT have checked box "Yes" |
| `___shortcut_671_true_checkbox_choice` | `___ivn_670` (NC_Progress_Agencies) has checked box "Yes" |
| `___shortcut_673_false` | NOT `___ivn_673` (variable 51 is true) |
| `___shortcut_67a2adf9a9054b5489024b62607d288a_choice` | `___ivn_261` (NC_Type_of_Resolution) == "NC_Deferred" |
| `___shortcut_6b93e2174bce45228f9318483dc47f7d_false` | NOT `___ivn_6b93e2174bce45228f9318483dc47f7d` (F_Pardon is true) |
| `___shortcut_764977b1f9a14d5f95fb6351be64c102_false` | `___ivn_e99c07d2e8c44e16ba8128c1f0299462` (NC_In_other_Court?) does NOT have checked box "yes" |
| `___shortcut_764977b1f9a14d5f95fb6351be64c102_true_checkbox_choice` | `___ivn_e99c07d2e8c44e16ba8128c1f0299462` (NC_In_other_Court?) has checked box "yes" |
| `___shortcut_82_false` | NOT `___ivn_82` (Attorney is true) |
| `___shortcut_84e8094d2a09472282cfddb78b704341_false` | NOT `___ivn_84e8094d2a09472282cfddb78b704341` (M_Void&Sael is true) |
| `___shortcut_863b822cc48947b7b0df84fdcf638100_false` | NOT `___ivn_863b822cc48947b7b0df84fdcf638100` (variable 55 is true) |
| `___shortcut_90add5f3c252404f9e36ed6f2559b694_false` | NOT `___ivn_90add5f3c252404f9e36ed6f2559b694` (F_Single_Incident is true) |
| `___shortcut_915b42cf0a2c450d966b936d8beb6028_false` | NOT `___ivn_915b42cf0a2c450d966b936d8beb6028` (F_On_List is true) |
| `___shortcut_9c2571ce23034a7496248a6b421c7687_false` | NOT `___ivn_9c2571ce23034a7496248a6b421c7687` (F_Seven_Exclusions is true) |
| `___shortcut_aa66626cbe8940e4bb24be3dc15133be_false` | NOT `___ivn_aa66626cbe8940e4bb24be3dc15133be` (NC_Overflow is true) |
| `___shortcut_b939362f13f54e159d1bc6e04f98afcb_false` | NOT `___ivn_b939362f13f54e159d1bc6e04f98afcb` (M_Overflow is true) |
| `___shortcut_bd64dd2caa514d58b5b175425be634a6_false` | NOT `___ivn_bd64dd2caa514d58b5b175425be634a6` (variable 30 is true) |
| `___shortcut_dfac70735eed47c0aebba440c59fb7e4_false` | NOT `___ivn_dfac70735eed47c0aebba440c59fb7e4` (F_Single_(1)(d) is true) |
| `___shortcut_e1c428cf59354fa98923d6b0141429ba_false` | NOT `___ivn_e1c428cf59354fa98923d6b0141429ba` (NC_DWP_60D_T is true) |
| `___shortcut_f7fcab5351fb47c2afed1d1f06631d55_false` | NOT `___ivn_f7fcab5351fb47c2afed1d1f06631d55` (F_Multiple_List_Felonies is true) |
| `___shortcut_fa8fffeb424344c6a22f66aebeeaa429_choice` | `___ivn_1254603fb4094071bf8bba6f3cb1d710` (M_V&S_Statute) == "275" |
| `___shortcut_fc6a909fed59451480e16cac5ee2649d_choice` | `___ivn_1254603fb4094071bf8bba6f3cb1d710` (M_V&S_Statute) == "276" |

## Full display_map (as served by the app)

```json
{
 "Now": "Now",
 "Today": "Today",
 "___ivn_4": "Full_Name",
 "___ivn_5": "Street_Address",
 "___ivn_6": "City__State__Zip_Code",
 "___ivn_7": "Phone_Number",
 "___ivn_8": "DOB",
 "___ivn_9": "SSN",
 "___ivn_12": "Personal_Information",
 "___ivn_14": "Loop",
 "___ivn_16": "Type_of_Expungement",
 "___ivn_22": "F_Case_Number",
 "___ivn_28": "M_download_Misd_Pet is true",
 "___ivn_30": "NC_Download_NC_Pet is true",
 "___ivn_33": "F_County",
 "___ivn_34": "F_Division",
 "___ivn_35": "F_Jail_ID",
 "___ivn_36": "F_Arrest_Date",
 "___ivn_44": "F_Lower_Court",
 "___ivn_48": "F_Lower_Ct_Case_No",
 "___ivn_49": "F_Lower_CT_Charge_1",
 "___ivn_50": "F_Lower_CT_Charge_2",
 "___ivn_51": "F_Lower_CT_Charge_3",
 "___ivn_52": "F_Lower_CT_Charge_4",
 "___ivn_53": "F_Lower_CT_Charge_5",
 "___ivn_54": "F_Lower_CT_Charge_6",
 "___ivn_68": "F_Rehab_in_Prison",
 "___ivn_69": "F_Rehab_Out",
 "___ivn_70": "F_You_Have_Changed",
 "___ivn_71": "F_Law_Abiding",
 "___ivn_72": "F_Impact",
 "___ivn_73": "F_difference",
 "___ivn_74": "F_Add_Info_for_Judge",
 "___ivn_78": "F_Addl_Info_case",
 "___ivn_82": "Attorney is true",
 "___ivn_87": "M_Case_Number",
 "___ivn_89": "M_County",
 "___ivn_90": "M_Division",
 "___ivn_91": "M_Jail_ID",
 "___ivn_92": "M_Arrest_Date",
 "___ivn_121": "NC_Case_No",
 "___ivn_123": "NC_County",
 "___ivn_124": "NC_Division",
 "___ivn_131": "NC_Addition_Info",
 "___ivn_138": "NC_jail_ID",
 "___ivn_139": "NC_Arrest_Date",
 "___ivn_158": "M_Victims",
 "___ivn_159": "M_Relevant_Information",
 "___ivn_168": "M_Agencies",
 "___ivn_170": "NC_Agencies",
 "___ivn_187": "F_Agencies",
 "___ivn_189": "F_Get_Petition is true",
 "___ivn_196": "Attorney_Name_Address_Phone",
 "___ivn_201": "ReDocket is true",
 "___ivn_206": "Redocket_Display is true",
 "___ivn_216": "Filing_Pet is true",
 "___ivn_226": "Will_leave_feedback is true",
 "___ivn_232": "AttorneyX",
 "___ivn_233": "AttorneyB",
 "___ivn_238": "ReDocket_SeeBelowX",
 "___ivn_239": "Redocket_SeeBelowB",
 "___ivn_240": "Feedback",
 "___ivn_241": "User_Email",
 "___ivn_243": "F_Conv_last_5 is true",
 "___ivn_244": "F_Pend_Chg is true",
 "___ivn_245": "F_Finish_5_ago is true",
 "___ivn_261": "NC_Type_of_Resolution",
 "___ivn_274": "NC_A_60_D is true",
 "___ivn_284": "NC_DWOP_F_or_M?",
 "___ivn_288": "NC_DWOP_F_3_Yr? is true",
 "___ivn_290": "NC_DWOP_M_1 is true",
 "___ivn_292": "NC_GJ_6_Mo_Ago? is true",
 "___ivn_298": "NC_DWP_60D",
 "___ivn_359": "F_Cond_Disc is true",
 "___ivn_360": "F_Cond_X",
 "___ivn_361": "F_Cond_Discharge",
 "___ivn_364": "variable_18 is true",
 "___ivn_368": "M_Sex_Off is true",
 "___ivn_369": "M_5yr is true",
 "___ivn_370": "M_Enhanc is true",
 "___ivn_372": "M_Pend_Chg is true",
 "___ivn_376": "M_Enhanc_Pass is true",
 "___ivn_379": "M_Cond_X_1",
 "___ivn_380": "M_Cond_Discharge",
 "___ivn_404": "M_Addl_Case_Info",
 "___ivn_406": "IFP is true",
 "___ivn_408": "variable 1 is true",
 "___ivn_464": "NC_DM_Plea_Deal?",
 "___ivn_476": "F_Court",
 "___ivn_479": "M_Court",
 "___ivn_485": "NC_Court",
 "___ivn_489": "F_Proposed_Findings ",
 "___ivn_500": "M_Proposed_Findings",
 "___ivn_503": "NC_Want_Findings_in_Order",
 "___ivn_506": "F_Charge_1",
 "___ivn_507": "F_Charge_2",
 "___ivn_508": "F_Charge_3",
 "___ivn_509": "F_Charge_4",
 "___ivn_510": "F_Charge_5",
 "___ivn_511": "F_Charge_6",
 "___ivn_512": "F_Victims",
 "___ivn_514": "M_Charge_1",
 "___ivn_515": "M_Charge_2",
 "___ivn_516": "M_Charge_3",
 "___ivn_517": "M_Charge_4",
 "___ivn_518": "M_Charge_5",
 "___ivn_519": "M_Charge_6",
 "___ivn_521": "NC_Charge_1",
 "___ivn_522": "NC_Charge_2",
 "___ivn_523": "NC_Charge_3",
 "___ivn_524": "NC_Charge_4",
 "___ivn_525": "NC_Charge_5",
 "___ivn_526": "NC_Charge_6",
 "___ivn_528": "NC_DWP_After_Stop?",
 "___ivn_532": "NC_DWP_AFTER_7_17",
 "___ivn_540": "NC_A_After_Stop?",
 "___ivn_548": "NC_Pend charge? is true",
 "___ivn_550": "NC_A_After_7_14?",
 "___ivn_588": "variable 35 is true",
 "___ivn_590": "variable 36 is true",
 "___ivn_594": "variable 39 is true",
 "___ivn_599": "See_Sample",
 "___ivn_604": "Get Sample_Petition is true",
 "___ivn_620": "Skip_to_Charges",
 "___ivn_622": "F_Petition_Progress_Charges",
 "___ivn_625": "variable 5 is true",
 "___ivn_626": "F_Progress_LowerCt__Charges",
 "___ivn_629": "variable 7 is true",
 "___ivn_630": "F_Progress_Extra_Info",
 "___ivn_633": "variable 10 is true",
 "___ivn_634": "F_Progress_Agencies",
 "___ivn_637": "variable 34 is true",
 "___ivn_638": "F_Progess_Questions",
 "___ivn_642": "F_Lower_Ct_No",
 "___ivn_644": "variable 37 is true",
 "___ivn_645": "M_Petition_Progress_Ct",
 "___ivn_648": "variable 45 is true",
 "___ivn_649": "M_Progress_Petiton_Charges",
 "___ivn_652": "variable 46 is true",
 "___ivn_653": "M_Petition_Progress_Agencies",
 "___ivn_656": "variable 49 is true",
 "___ivn_662": "NC_Petition_Progress_Case",
 "___ivn_665": "variable 23 is true",
 "___ivn_666": "NC_Progress_Charges",
 "___ivn_669": "variable 50 is true",
 "___ivn_670": "NC_Progress_Agencies",
 "___ivn_673": "variable 51 is true",
 "ip_address": "IP address",
 "cl_session_id": "session_id",
 "Portal_group_id": "Portal_group_id",
 "Portal_client_id": "Portal_client_id",
 "___shortcut_28_false": "M_download_Misd_Pet is false",
 "___shortcut_30_false": "NC_Download_NC_Pet is false",
 "___shortcut_82_false": "Attorney is false",
 "___shortcut_17_choice": "Type_of_Expungement is \"Felony\"",
 "___shortcut_189_false": "F_Get_Petition is false",
 "___shortcut_201_false": "ReDocket is false",
 "___shortcut_206_false": "Redocket_Display is false",
 "___shortcut_20_choice": "Type_of_Expungement is \"Misdemeanor\"",
 "___shortcut_216_false": "Filing_Pet is false",
 "___shortcut_21_choice": "Type_of_Expungement is \"Non Conviction\"",
 "___shortcut_226_false": "Will_leave_feedback is false",
 "___shortcut_243_false": "F_Conv_last_5 is false",
 "___shortcut_244_false": "F_Pend_Chg is false",
 "___shortcut_245_false": "F_Finish_5_ago is false",
 "___shortcut_274_false": "NC_A_60_D is false",
 "___shortcut_288_false": "NC_DWOP_F_3_Yr? is false",
 "___shortcut_290_false": "NC_DWOP_M_1 is false",
 "___shortcut_292_false": "NC_GJ_6_Mo_Ago? is false",
 "___shortcut_359_false": "F_Cond_Disc is false",
 "___shortcut_364_false": "variable_18 is false",
 "___shortcut_368_false": "M_Sex_Off is false",
 "___shortcut_369_false": "M_5yr is false",
 "___shortcut_370_false": "M_Enhanc is false",
 "___shortcut_372_false": "M_Pend_Chg is false",
 "___shortcut_376_false": "M_Enhanc_Pass is false",
 "___shortcut_406_false": "IFP is false",
 "___shortcut_408_false": "variable 1 is false",
 "___shortcut_45_choice": "F_Lower_Court is \"F Lower Court Yes\"",
 "___shortcut_46_choice": "F_Lower_Court is \"F Lower Court NO\"",
 "___shortcut_490_false": "F_Proposed_Findings : \"F_No -Prop_Findings\" is false",
 "___shortcut_501_false": "M_Proposed_Findings: \"M_No -Prop_Findings\" is false",
 "___shortcut_504_false": "NC_Want_Findings_in_Order: \"No\" is false",
 "___shortcut_548_false": "NC_Pend charge? is false",
 "___shortcut_588_false": "variable 35 is false",
 "___shortcut_590_false": "variable 36 is false",
 "___shortcut_594_false": "variable 39 is false",
 "___shortcut_600_false": "See_Sample: \"Yes\" is false",
 "___shortcut_604_false": "Get Sample_Petition is false",
 "___shortcut_621_false": "Skip_to_Charges: \"Yes\" is false",
 "___shortcut_623_false": "F_Petition_Progress_Charges: \"Yes.\" is false",
 "___shortcut_625_false": "variable 5 is false",
 "___shortcut_627_false": "F_Progress_LowerCt__Charges: \"Yes\" is false",
 "___shortcut_629_false": "variable 7 is false",
 "___shortcut_631_false": "F_Progress_Extra_Info: \"Yes\" is false",
 "___shortcut_633_false": "variable 10 is false",
 "___shortcut_635_false": "F_Progress_Agencies: \"Yes.\" is false",
 "___shortcut_637_false": "variable 34 is false",
 "___shortcut_639_false": "F_Progess_Questions: \"Yes\" is false",
 "___shortcut_644_false": "variable 37 is false",
 "___shortcut_646_false": "M_Petition_Progress_Ct: \"Yes\" is false",
 "___shortcut_648_false": "variable 45 is false",
 "___shortcut_650_false": "M_Progress_Petiton_Charges: \"Yes\" is false",
 "___shortcut_652_false": "variable 46 is false",
 "___shortcut_654_false": "M_Petition_Progress_Agencies: \"Yes\" is false",
 "___shortcut_656_false": "variable 49 is false",
 "___shortcut_663_false": "NC_Petition_Progress_Case: \"Yes\" is false",
 "___shortcut_665_false": "variable 23 is false",
 "___shortcut_667_false": "NC_Progress_Charges: \"Yes\" is false",
 "___shortcut_669_false": "variable 50 is false",
 "___shortcut_671_false": "NC_Progress_Agencies: \"Yes\" is false",
 "___shortcut_673_false": "variable 51 is false",
 "___shortcut_262_choice": "NC_Type_of_Resolution is \"Acquittal\"",
 "___shortcut_263_choice": "NC_Type_of_Resolution is \"DWP\"",
 "___shortcut_264_choice": "NC_Type_of_Resolution is \"DWOP\"",
 "___shortcut_265_choice": "NC_Type_of_Resolution is \"Ref_GJ\"",
 "___shortcut_285_choice": "NC_DWOP_F_or_M? is \"Felony\"",
 "___shortcut_286_choice": "NC_DWOP_F_or_M? is \"Misdemeanor\"",
 "___shortcut_299_choice": "NC_DWP_60D is \"Yes\"",
 "___shortcut_300_choice": "NC_DWP_60D is \"No\"",
 "___shortcut_470_choice": "NC_DM_Plea_Deal? is \"Yes\"",
 "___shortcut_472_choice": "NC_DM_Plea_Deal? is \"No.\"",
 "___shortcut_477_choice": "F_Court is \"CIRCUIT\"",
 "___shortcut_478_choice": "F_Court is \"DISTRICT\"",
 "___shortcut_480_choice": "M_Court is \"CIRCUIT\"",
 "___shortcut_481_choice": "M_Court is \"DISTRICT\"",
 "___shortcut_486_choice": "NC_Court is \"DISTRICT\"",
 "___shortcut_487_choice": "NC_Court is \"CIRCUIT\"",
 "___shortcut_529_choice": "NC_DWP_After_Stop? is \"Yes\"",
 "___shortcut_530_choice": "NC_DWP_After_Stop? is \"No\"",
 "___shortcut_533_choice": "NC_DWP_AFTER_7_17 is \"Yes\"",
 "___shortcut_534_choice": "NC_DWP_AFTER_7_17 is \"No\"",
 "___shortcut_541_choice": "NC_A_After_Stop? is \"Yes\"",
 "___shortcut_542_choice": "NC_A_After_Stop? is \"No\"",
 "___shortcut_551_choice": "NC_A_After_7_14? is \"Yes\"",
 "___shortcut_552_choice": "NC_A_After_7_14? is \"No\"",
 "loop_iteration_number_14": "iteration number",
 "loop_original_iteration_number_14": "original iteration number",
 "___shortcut_490_true_checkbox_choice": "F_Proposed_Findings : \"F_No -Prop_Findings\" is true",
 "___shortcut_501_true_checkbox_choice": "M_Proposed_Findings: \"M_No -Prop_Findings\" is true",
 "___shortcut_504_true_checkbox_choice": "NC_Want_Findings_in_Order: \"No\" is true",
 "___shortcut_600_true_checkbox_choice": "See_Sample: \"Yes\" is true",
 "___shortcut_621_true_checkbox_choice": "Skip_to_Charges: \"Yes\" is true",
 "___shortcut_623_true_checkbox_choice": "F_Petition_Progress_Charges: \"Yes.\" is true",
 "___shortcut_627_true_checkbox_choice": "F_Progress_LowerCt__Charges: \"Yes\" is true",
 "___shortcut_631_true_checkbox_choice": "F_Progress_Extra_Info: \"Yes\" is true",
 "___shortcut_635_true_checkbox_choice": "F_Progress_Agencies: \"Yes.\" is true",
 "___shortcut_639_true_checkbox_choice": "F_Progess_Questions: \"Yes\" is true",
 "___shortcut_646_true_checkbox_choice": "M_Petition_Progress_Ct: \"Yes\" is true",
 "___shortcut_650_true_checkbox_choice": "M_Progress_Petiton_Charges: \"Yes\" is true",
 "___shortcut_654_true_checkbox_choice": "M_Petition_Progress_Agencies: \"Yes\" is true",
 "___shortcut_663_true_checkbox_choice": "NC_Petition_Progress_Case: \"Yes\" is true",
 "___shortcut_667_true_checkbox_choice": "NC_Progress_Charges: \"Yes\" is true",
 "___shortcut_671_true_checkbox_choice": "NC_Progress_Agencies: \"Yes\" is true",
 "___ivn_006448ae648a46bdbc5f773d7cdaea7f": "M_Other_Ct_No",
 "___ivn_01f2aded016f46e18f229ce85b85b8b3": "NC_Other_Chg_3",
 "___ivn_03fc832455924db4934045bd6360546c": "M_Was_in_Other Court is true",
 "___ivn_0b134cdb348b47b194385e3b3788b940": "NC_A_60D_T is true",
 "___ivn_0d1b7a600fc1453cb6895df69952aa09": "workbase 4",
 "___ivn_0da54d407f154b7b8f11e81688419267": "M_CD'd_? is true",
 "___ivn_10096f8cd4a04163a6ae9026e79a895f": "M_Other_Ct_Chg_5",
 "___ivn_1254603fb4094071bf8bba6f3cb1d710": "M_V&S_Statute",
 "___ivn_17d2cc65a3f04e3b9ccdccbc51c0c22a": "workbase 6",
 "___ivn_199fb86d105a4dbea7a7e1286dc7f00d": "M_Related_Case _Label",
 "___ivn_1a668aa533c7481a8c90c421b555a1f9": "Holder_1",
 "___ivn_1d5b6d05b44740bb837be4cef48f6491": "NC_Other_Chg_1",
 "___ivn_213d4131ff86483991249b62e878f217": "F_multiple_not_seven_excl is true",
 "___ivn_25b47dcf5a454101adf6e2df0b223b87": "NC_Other_Chg_5",
 "___ivn_2e48ac553ca24457b87db8274a661181": "Holder_2",
 "___ivn_2f1a61ebbf144312b1fddd48772e8805": "M_Finis_Sent_5Yrs is true",
 "___ivn_2f92a10573274b3487f1fb2626ff3dd6": "F_Class_D is true",
 "___ivn_3232bacad48e4527ad8ed6f3a40e7517": "F_Multiple_(1)(d) is true",
 "___ivn_3272eae1d952489caf2eabf8c9008992": "M_Other_Ct_Chg_2",
 "___ivn_35bd34fa9d6a4380a672a43363ee9e26": "workbase 5",
 "___ivn_3cff06ec0ef54b43a1fc8675055f96de": "M_Other_Ct_Chg_6",
 "___ivn_3f551221134b4aa1b25b2d0c9f97bfdc": "Holder_3",
 "___ivn_3fa97b591b7b4c78adb46a9279a653b8": "M_Other_Ct_Progress",
 "___ivn_44b6b605596c4bd085d0c43044d364ec": "NC_Other_Chg_See_Pet",
 "___ivn_48f27ac9576245d6abb08e7e955148c2": "F_Lower_Ct_Label",
 "___ivn_495e78b6affc4c6dacd13da7c8e8df25": "variable 54 is true",
 "___ivn_4b31c9195fd84cb8919ad38d0c7768a1": "F_Agencies_O overflow is true",
 "___ivn_4e5aa552224341dbb64650adf075578e": "Left_Blank",
 "___ivn_4f8aea7b78b740f391a59595b8fcde27": "workbase 1",
 "___ivn_6418e33de1f34f33bab3b9d655a3dbea": "workbase 3",
 "___ivn_667ab8db22ce4f758d2b89eb42e5c759": "NC_Related_Case_Label",
 "___ivn_6b93e2174bce45228f9318483dc47f7d": "F_Pardon is true",
 "___ivn_7adeeddbc8534344adddf1da3b83bbb8": "NC_Other_Chg_6",
 "___ivn_83782672a3354be78ffa464078640b24": "M_Other_Ct_Chg_3",
 "___ivn_84e8094d2a09472282cfddb78b704341": "M_Void&Sael is true",
 "___ivn_863b822cc48947b7b0df84fdcf638100": "variable 55 is true",
 "___ivn_90add5f3c252404f9e36ed6f2559b694": "F_Single_Incident is true",
 "___ivn_915b42cf0a2c450d966b936d8beb6028": "F_On_List is true",
 "___ivn_9538f9a7875345e0a868d7a9d8225629": "workbase 2",
 "___ivn_9c2571ce23034a7496248a6b421c7687": "F_Seven_Exclusions is true",
 "___ivn_a2f277bd8d6c43beb7928898cc1844b5": "NC_Related_Case_No.",
 "___ivn_a669e53c84aa464096a890a45a3e4c5e": "M_Related_Case",
 "___ivn_a6a45f1cff7f46368ec98a4837378b7b": "NC_Other_Chg_4",
 "___ivn_aa66626cbe8940e4bb24be3dc15133be": "NC_Overflow is true",
 "___ivn_b939362f13f54e159d1bc6e04f98afcb": "M_Overflow is true",
 "___ivn_bd64dd2caa514d58b5b175425be634a6": "variable 30 is true",
 "___ivn_c911ee02232d47759a98590e30994495": "M_Other_Ct_Chg_1",
 "___ivn_cec33f8f3cb149c4a9f2501bcd7a5c45": "NC_Other_Chg_2",
 "___ivn_d4775828bff44ecfabb9f2c48309b9bf": "See_Addendum",
 "___ivn_dfac70735eed47c0aebba440c59fb7e4": "F_Single_(1)(d) is true",
 "___ivn_e1c428cf59354fa98923d6b0141429ba": "NC_DWP_60D_T is true",
 "___ivn_e99c07d2e8c44e16ba8128c1f0299462": "NC_In_other_Court?",
 "___ivn_ec1fa83b5c0045dd92f2a6043f000a4d": "workbase 7",
 "___ivn_efbd6a4e9f984e3db3ac822e36bae78c": "workbase 8",
 "___ivn_f01d63376f934432993741d460d1926f": "M_Other_Ct_Chg_4",
 "___ivn_f4799555b27345bab116f370d633f583": "NC_other_Ct_Case_No",
 "___ivn_f7fcab5351fb47c2afed1d1f06631d55": "F_Multiple_List_Felonies is true",
 "___shortcut_03fc832455924db4934045bd6360546c_false": "M_Was_in_Other Court is false",
 "___shortcut_0b134cdb348b47b194385e3b3788b940_false": "NC_A_60D_T is false",
 "___shortcut_0da54d407f154b7b8f11e81688419267_false": "M_CD'd_? is false",
 "___shortcut_1f680741fb0943e7af7c4e9bebb8c3bb_false": "M_Other_Ct_Progress: \"yes\" is false",
 "___shortcut_213d4131ff86483991249b62e878f217_false": "F_multiple_not_seven_excl is false",
 "___shortcut_2f1a61ebbf144312b1fddd48772e8805_false": "M_Finis_Sent_5Yrs is false",
 "___shortcut_2f92a10573274b3487f1fb2626ff3dd6_false": "F_Class_D is false",
 "___shortcut_3232bacad48e4527ad8ed6f3a40e7517_false": "F_Multiple_(1)(d) is false",
 "___shortcut_495e78b6affc4c6dacd13da7c8e8df25_false": "variable 54 is false",
 "___shortcut_4b31c9195fd84cb8919ad38d0c7768a1_false": "F_Agencies_O overflow is false",
 "___shortcut_500b99ca8cd6419fb68173a9e5cdd046_false": "NC_Other_Chg_See_Pet: \"yes\" is false",
 "___shortcut_6b93e2174bce45228f9318483dc47f7d_false": "F_Pardon is false",
 "___shortcut_764977b1f9a14d5f95fb6351be64c102_false": "NC_In_other_Court?: \"yes\" is false",
 "___shortcut_84e8094d2a09472282cfddb78b704341_false": "M_Void&Sael is false",
 "___shortcut_863b822cc48947b7b0df84fdcf638100_false": "variable 55 is false",
 "___shortcut_90add5f3c252404f9e36ed6f2559b694_false": "F_Single_Incident is false",
 "___shortcut_915b42cf0a2c450d966b936d8beb6028_false": "F_On_List is false",
 "___shortcut_9c2571ce23034a7496248a6b421c7687_false": "F_Seven_Exclusions is false",
 "___shortcut_aa66626cbe8940e4bb24be3dc15133be_false": "NC_Overflow is false",
 "___shortcut_b939362f13f54e159d1bc6e04f98afcb_false": "M_Overflow is false",
 "___shortcut_bd64dd2caa514d58b5b175425be634a6_false": "variable 30 is false",
 "___shortcut_dfac70735eed47c0aebba440c59fb7e4_false": "F_Single_(1)(d) is false",
 "___shortcut_e1c428cf59354fa98923d6b0141429ba_false": "NC_DWP_60D_T is false",
 "___shortcut_f7fcab5351fb47c2afed1d1f06631d55_false": "F_Multiple_List_Felonies is false",
 "___shortcut_67a2adf9a9054b5489024b62607d288a_choice": "NC_Type_of_Resolution is \"NC_Deferred\"",
 "___shortcut_fa8fffeb424344c6a22f66aebeeaa429_choice": "M_V&S_Statute is \"275\"",
 "___shortcut_fc6a909fed59451480e16cac5ee2649d_choice": "M_V&S_Statute is \"276\"",
 "___shortcut_1f680741fb0943e7af7c4e9bebb8c3bb_true_checkbox_choice": "M_Other_Ct_Progress: \"yes\" is true",
 "___shortcut_500b99ca8cd6419fb68173a9e5cdd046_true_checkbox_choice": "NC_Other_Chg_See_Pet: \"yes\" is true",
 "___shortcut_764977b1f9a14d5f95fb6351be64c102_true_checkbox_choice": "NC_In_other_Court?: \"yes\" is true"
}
```