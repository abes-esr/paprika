# Paprika : general presentation

In Paprika, RCs and RAs are two core types of records used to manage bibliographic data:

RA (Authority Record):
An RA represents an authority record, which is a standardized entry for a person, organization, or entity. Authority records are used to uniquely identify contributors (such as authors) and ensure consistency across bibliographic databases. Each RA typically contains information like the preferred name form, alternative names, and other identifying attributes.

RC (Bibliographic Record / Access Point):
An RC represents a bibliographic record or access point—that is, a specific occurrence of a contributor (person, organization, etc.) within a bibliographic resource (such as a book, thesis, or article). RCs are linked to RAs when possible, indicating that the contributor in the bibliographic record matches a known authority. RCs can be:

Linked: Associated with an RA (the contributor is identified and matched).
Non-linked (Orphan): Not associated with any RA (the contributor is not yet matched to an authority record).
Summary:

RAs are unique, standardized authority entries.
RCs are individual bibliographic occurrences of contributors, which may or may not be linked to an RA.
This structure allows Paprika to align, validate, and manage contributor data across multiple bibliographic sources.



---

### Search Logic in Paprika

1. **User Input & Search Initialization**  
   The user provides search parameters (such as last name, first name, and source selection) via the interface or URL parameters. The application initializes the search by preparing the necessary variables and updating the UI to indicate a search is in progress.

2. **Launching Main and Background Searches**  
   For each selected source (e.g., Sudoc, HAL, mysource), the application launches a **main search** to find authority records (RA) and bibliographic records (RC).  
   - The main search retrieves the most relevant results based on the user’s input.
   - After the main search, a **background search** may be triggered to find additional, less strict matches (e.g., with relaxed criteria or alternative spellings).

3. **AJAX Requests to Web Services**  
   Each search (main or background) sends AJAX requests to the appropriate web service endpoints for the selected source. The responses contain lists of RAs and RCs matching the search criteria.

4. **Processing Results**  
   - For each RA or RC returned, the application creates an object (RA or RC class instance) and stores it in the global `allReferences` object.
   - For RCs, the application distinguishes between **linked** (associated with an RA) and **non-linked** (orphanbox) records.
   - Each record’s attributes are parsed, categorized, and additional information (like appellations, roles, etc.) is extracted.

5. **Displaying Results**  
   - The application updates the UI to display RAs and RCs, grouping them by appellation and status (linked or orphanbox).
   - Functions like `search_display_according_results_count()` determine which records to show and call the `show()` method on each relevant object to render it in the interface.

6. **User Interaction & Further Actions**  
   - Users can interact with the results: validate, link, or update records, or trigger additional searches.
   - In the production version, when a user modifies a link between an RC and an RA, the application sends an update request to the relevant source’s API and updates the UI and internal state based on the response. This published version saves nothing: the changes stay on screen.

7. **Error Handling & Feedback**  
   - The application handles errors from web services gracefully, displaying user-friendly messages and updating the UI accordingly.
   - Success and error states are tracked in each RC/RA object (e.g., via the `rasaved` property).

---

**In summary:**  
Paprika’s search logic orchestrates user-driven queries across multiple bibliographic sources, processes and categorizes the results, and manages their display and interaction in a unified interface, with robust handling for both main and background searches.


---
Paprika ensures that results are not displayed until all searches are finished by tracking the status of ongoing searches using two arrays: ra_running_searches and rc_running_searches. Each time a search (for RAs or RCs, main or background, and for each source) is launched, an identifier is pushed into the corresponding array. When a search completes (success or error), its identifier is removed from the array.

The function search_display_according_results_count() (see utilities.js) checks if both arrays are empty. Only when ra_running_searches.length == 0 and rc_running_searches.length == 0 does Paprika proceed to display the results. If any searches are still running, the display is postponed.

This mechanism guarantees that the UI is updated only after all asynchronous requests to all sources have completed, ensuring a consistent and complete display of results.
