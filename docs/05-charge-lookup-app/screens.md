# Find out what your charge is — every screen, verbatim

Entry URL: https://john-potter.app.law/find-out-what-your-charge-is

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

## S01 — How to find out if a crime is a felony or a misdemeanor and …

- Afterpattern block id: `1512126` · type: `info` · Back button: no

**Body:**

```markdown
# **How to find out if a crime is a felony or a misdemeanor and  what class it is.**
#
# **The Bad News:**
#
# Oddly, neither the KSP report portion (first part) of the KSP certification nor the AOC summary (last part) specifies whether a crime is a felony, misdemeanor, or violation or even what statute was violated. If the Certification contains a RAP sheet (middle section) it specifies whether a particular crime is a felony, misdemeanor or violation and gives the statute violated. But not all charges have a related RAP sheet entry, and even the RAP sheet doesn’t specify what class of felony or misdemeanor the charge is. Therefore, if you don't know what type of crime you have, finding out takes a little effort.
#
# **The Good News:**
#
# Each crime in Kentucky has a unique UOR (Uniform Offense Report) code. You can use this code to determine the severity of your charge and the applicable statute.
#
# The AOC portion of the KSP certification (the last section) will provide the UOR code for each charge. It appears as an unlabeled 7-digit number to the left of the description of the charge. To see an example from the Replica KSP Certification click [Here](https://expungeky.com/wp-content/uploads/2021/11/Replica_KSP_Certification_UOR_Page-1.pdf). The UOR codes are circled in red.
#
# You can obtain both the class of the crime and the statute violated by looking up the appropriate UOR code.
#
# One method is to click [Here](https://www.kycourts.gov/AOC/Information-and-Technology/Analytics/Documents/Drug_SupplementalReport.pdf), which will open a web page with all the UOR codes. You can scroll to the one applicable to you.
#
# Another method is to  click  [Here](https://expungeky.com/wp-content/uploads/2021/11/Searchable_UOR_Codes-1.pdf.zip) to download a searchable listing of all UOR codes.
#
# To get the information about your crime, click on the the search box, enter full 7-digit UOR code and hit search. If the search box answer does not contain the full description, you can double click on the number and it will take you to the UOR code in the listing.


# To see the UOR code for the Criminal Mischief 1st degree in the above example click [Here ](https://expungeky.com/wp-content/uploads/2021/11/UOR_Code_0014010_Criminal_Mischief_1st-1-1.pdf)(Scroll to bottom of page marked in red).
#
# If a UOR code or a charge has “OBS” next to it, the code is obsolete because the statute has changed in some significant way and that code will be replaced with a different code for future use. However, the original (now OBS) code still applies to your case.
#
# Sometimes the description of a charge or conviction will be incomplete or garbled. To see an example, click [Here](https://expungeky.com/wp-content/uploads/2022/03/Example-Garbled-Charge-Description-KSP-Cert.pdf). The KSP certification should show the item as eligible to be expunged, “yes,” and you can use the Non-conviction form to expunge the entry.  Just enter whatever information is available.
```

**Field 1** — type `acknowledgement` · variable `___ivn_f533552684584d05ae2f40f2f6836f10` (Felony? is true) · **required**

- Default: `true`

**Next screen:**

| answer submitted | → next |
|---|---|
| Continue | S02 |

---

## S02 — Thank you for using this app. Your session is complete.

- Afterpattern block id: `session-end` · type: `final` · Back button: yes
- Reached from: S01

**Body:**

```markdown
Thank you for using this app. Your session is complete.
```

*End of app.*

---
