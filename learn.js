function escapeHTML(str) {
  return str.replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c])
  );
}

// setupLearnView(capsule);

export function setupLearnView(capsule) {
  console.log("DEBUG capsule:", capsule);

  console.log("Has notes?", capsule.notes);
  console.log("Has quiz?", capsule.quiz);
  capsule.notes = Array.isArray(capsule.notes) ? capsule.notes : [];

  const learnSection = document.getElementById("learn-section");
  learnSection.innerHTML = `
  <h2>${capsule.title}</h2>
  <p><strong>Subject:</strong> ${capsule.subject}</p>
  <p><strong>Level:</strong> ${capsule.level}</p>
  <p>${capsule.description}</p>
  <hr>

  <div id="learn-tabs" class="mb-3">
    <button class="btn btn-outline-secondary btn-sm me-2 " data-tab="notes" aria-label="notes tab " >Notes</button>
    <button class="btn btn-outline-secondary btn-sm me-2  " data-tab="flashcards"  aria-label=" flashcard tab">Flashcards</button>
    <button class="btn btn-outline-secondary btn-sm me-2  " data-tab="quiz"aria-label=" quiz tab">Quiz</button>
  </div>
  

  <div id="learn-notes" >
  <input type="text" class="form-control mb-3" id="notesSearch" placeholder="Search notes..."aria-label="Search notes">
  <ol id="notesList">
  ${capsule.notes.map((n) => `<li>${escapeHTML(n)}</li>`).join("")}
</ol>

</div>



  <div id="learn-flashcard" hidden></div>
  <div id="quiz-container" hidden></div>
`;

  const learnTabs = document.querySelectorAll("#learn-tabs button");
  const learnViews = {
    notes: document.getElementById("learn-notes"),
    flashcards: document.getElementById("learn-flashcard"),
    quiz: document.getElementById("quiz-container"),
  };

  learnTabs.forEach((btn) => {
    btn.onclick = () => {
      const tab = btn.dataset.tab;
      Object.values(learnViews).forEach((el) => (el.hidden = true));
      learnViews[tab].hidden = false;
      // ✅ Render content when tab is shown
      if (tab === "flashcards") renderFlashcard();
      document.onkeydown = (e) => {
        // Spacebar → flip flashcard
        if (!learnViews.flashcards.hidden && e.code === "Space") {
          e.preventDefault(); // Prevent page scroll
          const wrapper = document.querySelector(".flip-wrapper");
          if (wrapper) wrapper.classList.toggle("flipped");
        }

        // [ → previous tab
        if (e.key === "[") {
          const active = document.querySelector("#learn-tabs .active");
          if (active.previousElementSibling) {
            active.previousElementSibling.click();
          } else {
            learnTabs[learnTabs.length - 1].click(); // wrap to last
          }
        }

        // ] → next tab
        if (e.key === "]") {
          const active = document.querySelector("#learn-tabs .active");
          if (active.nextElementSibling) {
            active.nextElementSibling.click();
          } else {
            learnTabs[0].click(); // wrap to first
          }
        }
      };
      if (tab === "quiz") renderQuiz();

      // Optional: highlight active tab
      learnTabs.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
    };
  });

  const notesSearch = document.getElementById("notesSearch");
  const notesList = document.getElementById("notesList");

  notesSearch.oninput = () => {
    const query = notesSearch.value.toLowerCase();
    const lis = notesList.querySelectorAll("li");

    capsule.notes.forEach((note, i) => {
      const li = lis[i];
      if (note.toLowerCase().includes(query) && query !== "") {
        li.style.backgroundColor = "#808683ff"; // light green
      } else {
        li.style.backgroundColor = ""; // reset
      }
    });
  };

  let flashcardIndex = 0;
  let showingBack = false;

  let known = new Set(loadProg(capsule.id).knownFlashcards || []);

  function markKnown(i, yes) {
    yes ? known.add(i) : known.delete(i);
    saveProg(capsule.id, {
      ...loadProg(capsule.id),
      knownFlashcards: [...known],
    });
  }

  function renderFlashcard() {
    const fc = capsule.flashcards[flashcardIndex];
    const flashcardDiv = document.getElementById("learn-flashcard");

    if (!fc) {
      flashcardDiv.innerHTML = "<p>No flashcards available.</p>";
      return;
    }

    flashcardDiv.innerHTML = `
    <div class="flip-wrapper mb-3">
  <div class="flip-inner">
    <div class="flip-front card mb-3 p-4 text-light  shadow-sm ">
      <div class="position-absolute top-0 end-0 p-2 text-light small">
        <strong>${flashcardIndex + 1}-${capsule.flashcards.length}</strong>
      </div>
      <p class=" text-center"><strong>Front:</strong><br>${escapeHTML(fc.front)}
</p>
    </div>
    <div class="flip-back card p-4 mb-3 text-light  shadow-sm">
      <div class="position-absolute top-0 end-0 p-2 text-light small">
       <strong>${flashcardIndex + 1}-${capsule.flashcards.length}</strong>
      </div>
      <p class=" text-center"><strong>Back:</strong><br>${escapeHTML(
        fc.back
      )}</p>
    </div>
  </div>
</div>
  </div>

      <div class="d-flex justify-content-center gap-2">
        <button class="btn btn-outline-primary btn-sm" id="flipFlashcard" aria-label="flip flashcard">Flip</button>
        <button class="btn btn-outline-secondary btn-sm" id="prevFlashcard">Previous</button>
        <button class="btn btn-outline-secondary btn-sm" id="nextFlashcard">Next</button>
      </div>
<button id="markKnownBtn" class="btn btn-sm btn-outline-success p-2">Known</button>
<button id="markUnknownBtn" class="btn btn-sm btn-outline-danger p-2">Unknown</button>
`;

    document.getElementById("markKnownBtn").onclick = () =>
      markKnown(flashcardIndex, true);
    document.getElementById("markUnknownBtn").onclick = () =>
      markKnown(flashcardIndex, false);

    document.getElementById("prevFlashcard").onclick = () => {
      if (flashcardIndex > 0) {
        flashcardIndex--;
        showingBack = false;
        renderFlashcard();
      }
    };

    document.getElementById("nextFlashcard").onclick = () => {
      if (flashcardIndex < capsule.flashcards.length - 1) {
        flashcardIndex++;
        showingBack = false;
        renderFlashcard();
      }
    };

    document.getElementById("flipFlashcard").onclick = () => {
      const wrapper = document.querySelector(".flip-wrapper");
      if (wrapper) wrapper.classList.toggle("flipped");
    };
  }

  function renderQuiz() {
    const quizDiv = document.getElementById("quiz-container");
    if (!capsule.quiz || capsule.quiz.length === 0) {
      quizDiv.innerHTML = "<p>No quiz available.</p>";
      return;
    }

    let currentIndex = 0;
    let correctAnswers = 0;

    function showQuestion() {
      const q = capsule.quiz[currentIndex];
      quizDiv.innerHTML = `
      <div class="card p-4 mb-3 text-light bg-dark">
        <p><strong>Q${currentIndex + 1}:</strong> ${q.question}</p>
        <ul class="list-unstyled">
          ${q.choices
            .map(
              (choice, j) => `
              <li>
                <button class=" quiz-choice" data-index="${j}">
                  ${choice}
                </button>
              </li>
            
            `
            )
            .join("")}
        </ul>
        <div id="quiz-feedback"></div>
      </div>
    `;

      const buttons = quizDiv.querySelectorAll("button[data-index]");
      buttons.forEach((btn) => {
        btn.onclick = () => {
          const chosen = parseInt(btn.dataset.index);
          const feedback = document.getElementById("quiz-feedback");

          // Disable all buttons
          buttons.forEach((b) => (b.disabled = true));

          if (chosen === q.answer) {
            correctAnswers++;
            feedback.innerHTML = `<p class="text-success">✅ Correct! ${q.explanation}</p>`;
          } else {
            feedback.innerHTML = `<p class="text-danger">❌ Incorrect. ${q.explanation}</p>`;
          }

          // Show "Next" button
          const nextBtn = document.createElement("button");
          nextBtn.className = "btn btn-outline-primary btn-sm mt-2";
          nextBtn.textContent =
            currentIndex < capsule.quiz.length - 1
              ? "Next Question →"
              : "Show Results";
          feedback.appendChild(nextBtn);

          nextBtn.onclick = () => {
            currentIndex++;
            if (currentIndex < capsule.quiz.length) {
              showQuestion();
            } else {
              showResults();
            }
          };
        };
      });
    }

    function showResults() {
      const score = Math.round((correctAnswers / capsule.quiz.length) * 100);
      const progressKey = `pc_progress_${capsule.id}`;
      const existing = JSON.parse(localStorage.getItem(progressKey)) || {};
      const updated = {
        ...existing,
        bestScore: Math.max(score, existing.bestScore || 0),
      };
      localStorage.setItem(progressKey, JSON.stringify(updated));

      quizDiv.innerHTML = ` 
      <div class="card p-4 text-center text-light bg-dark">
        <h4>Quiz Complete!</h4>
        <p><strong>Your Score:</strong> ${score}%</p>
        <p><strong>Best Score:</strong> ${updated.bestScore}%</p>
        <button id="backToLearn" class="btn btn-outline-light btn-sm mt-3">← Back to Learn</button>
      </div>
    `;

      document.getElementById("backToLearn").onclick = () => {
        document.querySelector('#learn-tabs button[data-tab="notes"]').click();
      };
    }

    showQuestion();
  }
}
