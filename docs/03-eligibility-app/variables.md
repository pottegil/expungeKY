# Kentucky Expungement Eligibility App — variables

Afterpattern stores answers in variables with machine names (`___ivn_N`). The app's own `display_map` gives the author's human-readable name. Shortcut conditions (`___shortcut_*`) are expressions over these variables.

| variable | author's name | type | screen | label (truncated) |
|---|---|---|---|---|
| `___ivn_68` | Intro is true | acknowledgement | S01 |  |
| `___ivn_122` | F_M_NC | radio | S02 | What kind of record do you want to expunge? |
| `___ivn_110` | F_PARDON is true | yesnoradio | S03 | Have you received a full Pardon from the governor? |
| `___ivn_147` | M_VOID is true | yesnoradio | S04 | Has your conviction been voided and Sealed? |
| `___ivn_149` | NC_Type | radio | S05 | How did your charge finally end (select one)? |
| `___ivn_88` | F_FIN_SENT_5Yrs is true | yesnoradio | S06 | Did you finish your sentence or probation more than 5 years ago? |
| `___ivn_89` |  | note | S06 | Your are **not** eligibe for an expungement. **You must wait until the |
| `___ivn_118` | F_EXCLUDED is true | yesnoradio | S07 | Is your offense one of the seven excluded offenses listed above? |
| `___ivn_73d77bb072d24983ba19978e190506e4` |  | note | S07 | You are not entitiled to an expungement. |
| `___ivn_136` | M_FIVE_YR is true | yesnoradio | S08 | Have you been convicted of a felony or misdemeanor in the past five ye |
| `___ivn_137` |  | note | S08 | You are **not** eligible to expunge a felony or a misdemeanor convicti |
| `___ivn_145` | M_FIN_SENT_5Yrs is true | yesnoradio | S09 | Did you finish your sentence or probation more than 5 years ago |
| `___ivn_146` |  | note | S09 | Your charge is **not** eligibe for expungement. You must wait until th |
| `___ivn_181` | NC_A__After_7_14 is true | yesnoradio | S10 | Was your acquittal entered after July 14, 2020 |
| `___ivn_182` |  | note | S10 | If your acquittal was entered after July 14, 2020 and the charge was e |
| `___ivn_220` | NC_A_Stop_APP | checkboxes | S10 | Do you want to stop this app and check on your acquittal? Please remem |
| `___ivn_184` | NC_DWP__After_7_14_1 is true | yesnoradio | S11 | Was your your case dismissed with prejudice after July 14, 2020 |
| `___ivn_185` |  | note | S11 | If your Dismissal with Prejudice was entered after July 14, 2020 and 1 |
| `___ivn_222` | NC_DWP_After_Stop | checkboxes | S11 | Do you want to stop this app and check on your acquittal? But remember |
| `___ivn_61` | NC_DWOP_FURTHER is true | yesnoradio | S12 | Are there any further proceedings pending? |
| `___ivn_62` |  | note | S12 | You are not entitled to an expungement you must wait until your case i |
| `___ivn_51` | NC_GJ_FURTHER is true | yesnoradio | S13 | Are there any further proceedings pending? |
| `___ivn_52` |  | note | S13 | You are not entitled to an expungement you must wait until your case i |
| `___ivn_70` | NC_OTHER is true | acknowledgement | S14 |  |
| `___ivn_72` | F_CLEAN_FIVE_YR is true | yesnoradio | S15 | Have you been convicted of a felony or misdemeanor in the past five ye |
| `___ivn_73` |  | note | S15 | You are **not** eligible to expunge a felony or a misdemeanor convicti |
| `___ivn_158` | M_PENDING | radio | S17 | Do you have any pending misdemeanor or felony charges? |
| `___ivn_161` |  | note | S17 | You are **not** eligible for an expungement. You must wait until your  |
| `___ivn_20` | NC_A_OVER is true | yesnoradio | S18 | Are there any further proceedings pending? |
| `___ivn_32` |  | note | S18 | You are not entitled to an expungement at this time. You must wait unt |
| `___ivn_39` | NC_DWP_FURTHER is true | yesnoradio | S19 | Are there any further proceedings pending? |
| `___ivn_40` |  | note | S19 | You are not entitled to an expungement. You must wait until your case  |
| `___ivn_54` | NC_DWOP_Deal is true | yesnoradio | S20 | Was that dismissal of ths charge in exhange for you pleading guilty to |
| `___ivn_55` |  | note | S20 | You are not entitiled to any expungement of this charge. The dismissal |
| `___ivn_64` | NC_GJ_6MO is true | yesnoradio | S21 | Has it been more than 6 months since your case was referred to the Gra |
| `___ivn_65` |  | note | S21 | YOU ARE ENTITLED TO AN EXPUNGEMENT. THERE ARE NO FEES TO FILE FOR, OR  |
| `___ivn_66` |  | note | S21 | You are not entitled to an expungement. You must wait until the 6 mont |
| `___ivn_155` | F_PENDING | radio | S22 | Do you have any pending misdemeanor or felony charges? |
| `___ivn_162` |  | note | S22 | You are **not** eligible for an expungement. You must wait until your  |
| `___ivn_482a40c585bd422ca4ab9f9c067fb760` |  | note | S22 | YOU ARE ENTITLED TO AN EXPUNGMENT. TO OBTAIN AN EXPUNGEMENT YOU WILL H |
| `___ivn_ce1402f53a4446068c75d0c17833bffe` | F_Printout | checkboxes | S22 |  |
| `___ivn_37ccfd9fb7e449c4a3d9f9590e5f7ca7` | F_Printou_Identifyier | text | S22 | Would you like to add a label, case name or other material to identify |
| `___ivn_127` | NC_FEEDBACK | checkboxes | S23 |  |
| `___ivn_130` | USER_FEEDBACK | area | S23 | Type your feedback here. |
| `___ivn_131` | USER_EMAIL | text | S23 | Your email. (Optional) |
| `___ivn_4aee1e93d70a434c9b091af7575ee1e1` |  | note | S23 | You must continue by hittng the "continue" button to send your email. |
| `___ivn_101` | M_IS_ENHANC is true | yesnoradio | S24 | Is your conviction one that could be used to increase the penalty for  |
| `___ivn_22` | NC_A_60_Days is true | yesnoradio | S25 | Did your case end more than 60 days ago? |
| `___ivn_23` |  | note | S25 | YOU ARE ENTITLED TO AN EXPUNGEMENT. THERE ARE NO FEES TO FILE FOR, OR  |
| `___ivn_35` |  | note | S25 | You are not entitled to an expungement at this time. You must wait unt |
| `___ivn_48` | NC_DWP_Deal is true | yesnoradio | S26 | Was the dismissal of ths charge in exhange for you pleading guilty to  |
| `___ivn_49` |  | note | S26 | You are not entitiled to any expungement of this charge. The dismissal |
| `___ivn_201` | NC_DWOP_F_M | radio | S27 | Was your charge a Felony, a Misdemeanor or less serious charge? |
| `___ivn_233` | F_Get_Printout_Pardon is true | acknowledgement | S28 |  |
| `___ivn_a69e4300f39f4f44baf25f339b847f2e` |  | note | S29 | And thanks for your feedback. It is appreciated |
| `___ivn_af99710c388143dcbf65616777f5901c` |  | note | S29 | To exit this program close this window. |
| `___ivn_97` | M_ENHANC_EXPIRED is true | yesnoradio | S30 | Has the time expired in which this conviction could be used to enhance |
| `___ivn_99` |  | note | S30 | You are **not** eligible. You must wait until the conviction can no lo |
| `___ivn_84` | M_SEX_OFF is true | yesnoradio | S31 | Is your conviction for a crime a sex offense? |
| `___ivn_85` | M_CHILD is true | yesnoradio | S31 | Is your conviction a crime against a child? |
| `___ivn_86` |  | note | S31 | You are **not** eligible. Your conviction is not eleigible to be expun |
| `___ivn_148` |  | note | S31 | YOUR ARE ELIGIBLE FOR AN EXPUNGEMENT. TO OBTAIN AN EXPUNGEMENT YOU WIL |
| `___ivn_225` | M_Want_Printout | checkboxes | S31 | Would you like a printout of your answers? |
| `___ivn_227` | M_Printout_Case_Id | text | S31 | Would you like to identify this case on your answer sheet. If so type  |
| `___ivn_42` | NC_DWP_60_Days is true | yesnoradio | S32 | Did your case end more than 60 days ago? |
| `___ivn_43` |  | note | S32 | YOU ARE ENTITLED TO AN EXPUNGEMENT. THERE ARE NO FEES TO FILE FOR, OR  |
| `___ivn_46` |  | note | S32 | You are not entitlle to an expungement. You must wait until the 60 day |
| `___ivn_57` | NC_DWOP_3YEARS is true | yesnoradio | S33 | Did your case end more than 3 years ago? |
| `___ivn_58` |  | note | S33 | YOU ARE ENTITLED TO AN EXPUNGEMENT. THERE ARE NO FEES TO FILE FOR, OR  |
| `___ivn_59` |  | note | S33 | You are not entitled to an expungement. You must wait until the 3 year |
| `___ivn_193` | NC_DWOP_M_1YR is true | yesnoradio | S34 | Did your case end more than 1 year ago? |
| `___ivn_194` |  | note | S34 | YOU ARE ENTITLED TO AN EXPUNGEMENT. THERE ARE NO FEES TO FILE FOR, OR  |
| `___ivn_195` |  | note | S34 | You are not entitled to an expungement. You must wait until a year has |
| `___ivn_239` | M_Here_Prt_V__E is true | acknowledgement | S36 |  |
| `___ivn_241` | M_ is true | acknowledgement | S37 |  |
| `___ivn_237` | variable_35_1 is true | acknowledgement | S38 |  |
| `___ivn_229` | M_HERE_PRT_NV_NE is true | acknowledgement | S39 |  |

## Shortcut condition definitions

| shortcut | meaning |
|---|---|
| `___shortcut_101_false` | NOT `___ivn_101` (M_IS_ENHANC is true) |
| `___shortcut_110_false` | NOT `___ivn_110` (F_PARDON is true) |
| `___shortcut_118_false` | NOT `___ivn_118` (F_EXCLUDED is true) |
| `___shortcut_123_choice` | `___ivn_122` (F_M_NC) == "F_Guilty" |
| `___shortcut_124_choice` | `___ivn_122` (F_M_NC) == "M_Guilty" |
| `___shortcut_128_false` | `___ivn_127` (NC_FEEDBACK) does NOT have checked box "YES" |
| `___shortcut_128_true_checkbox_choice` | `___ivn_127` (NC_FEEDBACK) has checked box "YES" |
| `___shortcut_134_choice` | `___ivn_122` (F_M_NC) == "NC" |
| `___shortcut_136_false` | NOT `___ivn_136` (M_FIVE_YR is true) |
| `___shortcut_145_false` | NOT `___ivn_145` (M_FIN_SENT_5Yrs is true) |
| `___shortcut_147_false` | NOT `___ivn_147` (M_VOID is true) |
| `___shortcut_150_choice` | `___ivn_149` (NC_Type) == "NC_A" |
| `___shortcut_151_choice` | `___ivn_149` (NC_Type) == "NC_DWP" |
| `___shortcut_152_choice` | `___ivn_149` (NC_Type) == "NC_DWOP" |
| `___shortcut_153_choice` | `___ivn_149` (NC_Type) == "NC_GJ" |
| `___shortcut_154_choice` | `___ivn_149` (NC_Type) == "NC_Other" |
| `___shortcut_156_choice` | `___ivn_155` (F_PENDING) == "Yes" |
| `___shortcut_157_choice` | `___ivn_155` (F_PENDING) == "No" |
| `___shortcut_159_choice` | `___ivn_158` (M_PENDING) == "Yes" |
| `___shortcut_160_choice` | `___ivn_158` (M_PENDING) == "No" |
| `___shortcut_181_false` | NOT `___ivn_181` (NC_A__After_7_14 is true) |
| `___shortcut_184_false` | NOT `___ivn_184` (NC_DWP__After_7_14_1 is true) |
| `___shortcut_193_false` | NOT `___ivn_193` (NC_DWOP_M_1YR is true) |
| `___shortcut_202_choice` | `___ivn_201` (NC_DWOP_F_M) == "NC_DWOP_F" |
| `___shortcut_203_choice` | `___ivn_201` (NC_DWOP_F_M) == "NC_DWOP_M" |
| `___shortcut_20_false` | NOT `___ivn_20` (NC_A_OVER is true) |
| `___shortcut_221_false` | `___ivn_220` (NC_A_Stop_APP) does NOT have checked box "Yes" |
| `___shortcut_221_true_checkbox_choice` | `___ivn_220` (NC_A_Stop_APP) has checked box "Yes" |
| `___shortcut_223_false` | `___ivn_222` (NC_DWP_After_Stop) does NOT have checked box "Yes_Stop_App" |
| `___shortcut_223_true_checkbox_choice` | `___ivn_222` (NC_DWP_After_Stop) has checked box "Yes_Stop_App" |
| `___shortcut_226_false` | `___ivn_225` (M_Want_Printout) does NOT have checked box "Yes" |
| `___shortcut_226_true_checkbox_choice` | `___ivn_225` (M_Want_Printout) has checked box "Yes" |
| `___shortcut_229_false` | NOT `___ivn_229` (M_HERE_PRT_NV_NE is true) |
| `___shortcut_22_false` | NOT `___ivn_22` (NC_A_60_Days is true) |
| `___shortcut_233_false` | NOT `___ivn_233` (F_Get_Printout_Pardon is true) |
| `___shortcut_237_false` | NOT `___ivn_237` (variable_35_1 is true) |
| `___shortcut_239_false` | NOT `___ivn_239` (M_Here_Prt_V__E is true) |
| `___shortcut_241_false` | NOT `___ivn_241` (M_ is true) |
| `___shortcut_39_false` | NOT `___ivn_39` (NC_DWP_FURTHER is true) |
| `___shortcut_42_false` | NOT `___ivn_42` (NC_DWP_60_Days is true) |
| `___shortcut_48_false` | NOT `___ivn_48` (NC_DWP_Deal is true) |
| `___shortcut_51_false` | NOT `___ivn_51` (NC_GJ_FURTHER is true) |
| `___shortcut_54_false` | NOT `___ivn_54` (NC_DWOP_Deal is true) |
| `___shortcut_57_false` | NOT `___ivn_57` (NC_DWOP_3YEARS is true) |
| `___shortcut_61_false` | NOT `___ivn_61` (NC_DWOP_FURTHER is true) |
| `___shortcut_64_false` | NOT `___ivn_64` (NC_GJ_6MO is true) |
| `___shortcut_68_false` | NOT `___ivn_68` (Intro is true) |
| `___shortcut_70_false` | NOT `___ivn_70` (NC_OTHER is true) |
| `___shortcut_72_false` | NOT `___ivn_72` (F_CLEAN_FIVE_YR is true) |
| `___shortcut_84_false` | NOT `___ivn_84` (M_SEX_OFF is true) |
| `___shortcut_85_false` | NOT `___ivn_85` (M_CHILD is true) |
| `___shortcut_88_false` | NOT `___ivn_88` (F_FIN_SENT_5Yrs is true) |
| `___shortcut_97_false` | NOT `___ivn_97` (M_ENHANC_EXPIRED is true) |
| `___shortcut_d1d63f333de04449a2ccbb0908108eda_false` | `___ivn_ce1402f53a4446068c75d0c17833bffe` (F_Printout) does NOT have checked box "f_Wants" |
| `___shortcut_d1d63f333de04449a2ccbb0908108eda_true_checkbox_choice` | `___ivn_ce1402f53a4446068c75d0c17833bffe` (F_Printout) has checked box "f_Wants" |

## Full display_map (as served by the app)

```json
{
 "Now": "Now",
 "Today": "Today",
 "___ivn_1": "Introduction",
 "___ivn_20": "NC_A_OVER is true",
 "___ivn_22": "NC_A_60_Days is true",
 "___ivn_39": "NC_DWP_FURTHER is true",
 "___ivn_42": "NC_DWP_60_Days is true",
 "___ivn_48": "NC_DWP_Deal is true",
 "___ivn_51": "NC_GJ_FURTHER is true",
 "___ivn_54": "NC_DWOP_Deal is true",
 "___ivn_57": "NC_DWOP_3YEARS is true",
 "___ivn_61": "NC_DWOP_FURTHER is true",
 "___ivn_64": "NC_GJ_6MO is true",
 "___ivn_68": "Intro is true",
 "___ivn_70": "NC_OTHER is true",
 "___ivn_72": "F_CLEAN_FIVE_YR is true",
 "___ivn_84": "M_SEX_OFF is true",
 "___ivn_85": "M_CHILD is true",
 "___ivn_88": "F_FIN_SENT_5Yrs is true",
 "___ivn_97": "M_ENHANC_EXPIRED is true",
 "___ivn_101": "M_IS_ENHANC is true",
 "___ivn_110": "F_PARDON is true",
 "___ivn_118": "F_EXCLUDED is true",
 "___ivn_122": "F_M_NC",
 "___ivn_127": "NC_FEEDBACK",
 "___ivn_130": "USER_FEEDBACK",
 "___ivn_131": "USER_EMAIL",
 "___ivn_136": "M_FIVE_YR is true",
 "___ivn_145": "M_FIN_SENT_5Yrs is true",
 "___ivn_147": "M_VOID is true",
 "___ivn_149": "NC_Type",
 "___ivn_155": "F_PENDING",
 "___ivn_158": "M_PENDING",
 "___ivn_181": "NC_A__After_7_14 is true",
 "___ivn_184": "NC_DWP__After_7_14_1 is true",
 "___ivn_193": "NC_DWOP_M_1YR is true",
 "___ivn_201": "NC_DWOP_F_M",
 "___ivn_220": "NC_A_Stop_APP",
 "___ivn_222": "NC_DWP_After_Stop",
 "___ivn_225": "M_Want_Printout",
 "___ivn_227": "M_Printout_Case_Id",
 "___ivn_229": "M_HERE_PRT_NV_NE is true",
 "___ivn_233": "F_Get_Printout_Pardon is true",
 "___ivn_237": "variable_35_1 is true",
 "___ivn_239": "M_Here_Prt_V__E is true",
 "___ivn_241": "M_ is true",
 "ip_address": "IP address",
 "cl_session_id": "session_id",
 "Portal_group_id": "Portal_group_id",
 "Portal_client_id": "Portal_client_id",
 "___shortcut_20_false": "NC_A_OVER is false",
 "___shortcut_22_false": "NC_A_60_Days is false",
 "___shortcut_39_false": "NC_DWP_FURTHER is false",
 "___shortcut_42_false": "NC_DWP_60_Days is false",
 "___shortcut_48_false": "NC_DWP_Deal is false",
 "___shortcut_51_false": "NC_GJ_FURTHER is false",
 "___shortcut_54_false": "NC_DWOP_Deal is false",
 "___shortcut_57_false": "NC_DWOP_3YEARS is false",
 "___shortcut_61_false": "NC_DWOP_FURTHER is false",
 "___shortcut_64_false": "NC_GJ_6MO is false",
 "___shortcut_68_false": "Intro is false",
 "___shortcut_70_false": "NC_OTHER is false",
 "___shortcut_72_false": "F_CLEAN_FIVE_YR is false",
 "___shortcut_84_false": "M_SEX_OFF is false",
 "___shortcut_85_false": "M_CHILD is false",
 "___shortcut_88_false": "F_FIN_SENT_5Yrs is false",
 "___shortcut_97_false": "M_ENHANC_EXPIRED is false",
 "___shortcut_101_false": "M_IS_ENHANC is false",
 "___shortcut_110_false": "F_PARDON is false",
 "___shortcut_118_false": "F_EXCLUDED is false",
 "___shortcut_128_false": "NC_FEEDBACK: \"YES\" is false",
 "___shortcut_136_false": "M_FIVE_YR is false",
 "___shortcut_145_false": "M_FIN_SENT_5Yrs is false",
 "___shortcut_147_false": "M_VOID is false",
 "___shortcut_181_false": "NC_A__After_7_14 is false",
 "___shortcut_184_false": "NC_DWP__After_7_14_1 is false",
 "___shortcut_193_false": "NC_DWOP_M_1YR is false",
 "___shortcut_221_false": "NC_A_Stop_APP: \"Yes\" is false",
 "___shortcut_223_false": "NC_DWP_After_Stop: \"Yes_Stop_App\" is false",
 "___shortcut_226_false": "M_Want_Printout: \"Yes\" is false",
 "___shortcut_229_false": "M_HERE_PRT_NV_NE is false",
 "___shortcut_233_false": "F_Get_Printout_Pardon is false",
 "___shortcut_237_false": "variable_35_1 is false",
 "___shortcut_239_false": "M_Here_Prt_V__E is false",
 "___shortcut_241_false": "M_ is false",
 "___shortcut_123_choice": "F_M_NC is \"F_Guilty\"",
 "___shortcut_124_choice": "F_M_NC is \"M_Guilty\"",
 "___shortcut_134_choice": "F_M_NC is \"NC\"",
 "___shortcut_150_choice": "NC_Type is \"NC_A\"",
 "___shortcut_151_choice": "NC_Type is \"NC_DWP\"",
 "___shortcut_152_choice": "NC_Type is \"NC_DWOP\"",
 "___shortcut_153_choice": "NC_Type is \"NC_GJ\"",
 "___shortcut_154_choice": "NC_Type is \"NC_Other\"",
 "___shortcut_156_choice": "F_PENDING is \"Yes\"",
 "___shortcut_157_choice": "F_PENDING is \"No\"",
 "___shortcut_159_choice": "M_PENDING is \"Yes\"",
 "___shortcut_160_choice": "M_PENDING is \"No\"",
 "___shortcut_202_choice": "NC_DWOP_F_M is \"NC_DWOP_F\"",
 "___shortcut_203_choice": "NC_DWOP_F_M is \"NC_DWOP_M\"",
 "loop_iteration_number_1": "iteration number",
 "loop_original_iteration_number_1": "original iteration number",
 "___shortcut_128_true_checkbox_choice": "NC_FEEDBACK: \"YES\" is true",
 "___shortcut_221_true_checkbox_choice": "NC_A_Stop_APP: \"Yes\" is true",
 "___shortcut_223_true_checkbox_choice": "NC_DWP_After_Stop: \"Yes_Stop_App\" is true",
 "___shortcut_226_true_checkbox_choice": "M_Want_Printout: \"Yes\" is true",
 "___ivn_37ccfd9fb7e449c4a3d9f9590e5f7ca7": "F_Printou_Identifyier",
 "___ivn_3fc5a2b296004346a61bda240a26efeb": "workbase 1",
 "___ivn_5da9544d89b24505bf93769fbfe3cb78": "workbase 2",
 "___ivn_ce1402f53a4446068c75d0c17833bffe": "F_Printout",
 "___shortcut_d1d63f333de04449a2ccbb0908108eda_false": "F_Printout: \"f_Wants\" is false",
 "___shortcut_d1d63f333de04449a2ccbb0908108eda_true_checkbox_choice": "F_Printout: \"f_Wants\" is true"
}
```