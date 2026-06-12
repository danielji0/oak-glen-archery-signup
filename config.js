// ============================================================
//  Oak Glen Archery — Configuration
// ============================================================
//  After you deploy the Google Apps Script (see README.md),
//  paste your Web App URL between the quotes below.
//  It looks like:
//  https://script.google.com/macros/s/AKfy....../exec
// ============================================================

const CONFIG = {
  ENDPOINT: "https://script.google.com/macros/s/AKfycbwMTAFdORhRvOQnwXrNrHJK7NpMrQgAvXw5wB-WJwKPvM_SjWLChSuVr5Q3y1hKSeCWlA/exec",

  // Options shown in the form's dropdowns. Edit freely.
  ACTIVITIES: ["Archery"],
  AGE_GROUPS: [
    "7", "8", "9", "10", "11", "12",
    "College Student",
    "Serving One",
    "Trainee",
  ],
  LOCALITIES: ["Irvine", "San Juan Capistrano", "Huntington Beach", "San Diego"],
};
