# Charge lookup helper: "Find out what your charge is"

| | |
|---|---|
| Live URL | https://john-potter.app.law/find-out-what-your-charge-is |
| Platform | Afterpattern (compiled app id 588038), default "brooklyn" theme (blue buttons, no ExpungeKY logo). It looks different from the two main apps. |
| Linked from | FAQ Q10 ("How can I find out what type and class conviction I have?") only |
| Screens | 1 information screen + Afterpattern's session-end screen |

It is a single page explaining how to find out whether a charge is a felony, misdemeanor or violation, and its class, using the 7-digit
UOR code from the KSP certification. It links to example PDFs and the UOR code lists. In the rebuild it can be a plain content page
(no interaction), as long as the text is reproduced verbatim from [screens.md](screens.md) / [raw/blocks.json](raw/blocks.json).

Links on the page (all five are mirrored in `../assets/linked-documents/`):

| Anchor | URL |
|---|---|
| Here | https://expungeky.com/wp-content/uploads/2021/11/Replica_KSP_Certification_UOR_Page-1.pdf |
| Here | https://www.kycourts.gov/AOC/Information-and-Technology/Analytics/Documents/Drug_SupplementalReport.pdf |
| Here | https://expungeky.com/wp-content/uploads/2021/11/Searchable_UOR_Codes-1.pdf.zip |
| Here | https://expungeky.com/wp-content/uploads/2021/11/UOR_Code_0014010_Criminal_Mischief_1st-1-1.pdf |
| Here | https://expungeky.com/wp-content/uploads/2022/03/Example-Garbled-Charge-Description-KSP-Cert.pdf |

Files: [screens.md](screens.md) (verbatim), [flow.md](flow.md), [variables.md](variables.md), [raw/](raw/).
