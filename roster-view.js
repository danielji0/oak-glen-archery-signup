/* Shared roster fetch + render (grouped by age, names A–Z). */
(function (global) {
  "use strict";

  function fullName(r) {
    return (r.firstName + " " + r.lastName).trim();
  }

  function ageGroupOrder() {
    return CONFIG.AGE_GROUPS || CONFIG.GRADES || [];
  }

  function sortPeople(a, b) {
    var last = a.lastName.toLowerCase().localeCompare(b.lastName.toLowerCase());
    if (last !== 0) return last;
    return a.firstName.toLowerCase().localeCompare(b.firstName.toLowerCase());
  }

  function groupByAgeGroup(rows) {
    var order = ageGroupOrder();
    var buckets = {};
    order.forEach(function (g) { buckets[g] = []; });

    rows.forEach(function (r) {
      var g = String(r.grade == null ? "" : r.grade);
      if (!buckets[g]) buckets[g] = [];
      buckets[g].push(r);
    });

    Object.keys(buckets).forEach(function (g) {
      buckets[g].sort(sortPeople);
    });

    var grouped = [];
    order.forEach(function (g) {
      if (buckets[g] && buckets[g].length) {
        grouped.push({ ageGroup: g, people: buckets[g] });
      }
    });

    Object.keys(buckets).forEach(function (g) {
      if (order.indexOf(g) === -1 && buckets[g].length) {
        grouped.push({ ageGroup: g, people: buckets[g] });
      }
    });

    return grouped;
  }

  function fetchRoster() {
    if (!CONFIG.ENDPOINT || CONFIG.ENDPOINT.indexOf("script.google.com") === -1) {
      return Promise.reject(new Error("Backend not configured."));
    }
    return fetch(CONFIG.ENDPOINT, { method: "GET" })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || res.status !== "ok") {
          throw new Error((res && res.message) || "Could not load roster.");
        }
        return res.rows || [];
      });
  }

  function renderRoster(container, rows, opts) {
    opts = opts || {};
    container.innerHTML = "";

    var grouped = groupByAgeGroup(rows);
    var total = rows.length;

    if (opts.countEl) {
      opts.countEl.textContent = total === 0
        ? "No signups yet"
        : total + (total === 1 ? " camper signed up" : " campers signed up");
    }

    if (!grouped.length) {
      var empty = document.createElement("p");
      empty.className = "roster-empty";
      empty.textContent = opts.emptyText || "No one has signed up yet.";
      container.appendChild(empty);
      return grouped;
    }

    grouped.forEach(function (section) {
      var block = document.createElement("section");
      block.className = "age-group-block";

      var heading = document.createElement("h3");
      heading.className = "age-group-heading";
      heading.textContent = section.ageGroup;
      block.appendChild(heading);

      var list = document.createElement("ul");
      list.className = "name-list";
      section.people.forEach(function (person) {
        var li = document.createElement("li");
        li.textContent = fullName(person);
        list.appendChild(li);
      });
      block.appendChild(list);
      container.appendChild(block);
    });

    return grouped;
  }

  global.RosterView = {
    fetchRoster: fetchRoster,
    groupByAgeGroup: groupByAgeGroup,
    renderRoster: renderRoster,
    fullName: fullName,
  };
})(window);
