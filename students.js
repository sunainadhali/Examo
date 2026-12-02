const message = document.querySelector("#studentsMessage");
const tableWrap = document.querySelector("#studentsTableWrap");
const body = document.querySelector("#studentDetails");
const form = document.querySelector("#addStudentForm");
const formError = document.querySelector("#studentAddError");
let data;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.className = isError ? "err" : "sub";
  message.hidden = false;
}

function renderStudents() {
  body.replaceChildren();
  data.students.forEach((student) => {
    const row = document.createElement("tr");
    [student.roll, student.name, student.cls, student.dob].forEach((value) => {
      const cell = document.createElement("td");
      cell.textContent = value == null ? "" : String(value);
      row.append(cell);
    });
    body.append(row);
  });
  tableWrap.hidden = data.students.length === 0;
  if (data.students.length === 0) showMessage("No students have been added yet.");
  else message.hidden = true;
}

try {
  const saved = localStorage.getItem("examdesk-v1");
  if (!saved) {
    showMessage("No saved student details were found. Sign in to the teacher dashboard first.", true);
  } else {
    data = JSON.parse(saved);
    if (!Array.isArray(data.students)) {
      data = null;
      showMessage("Student details could not be loaded because the saved data is invalid.", true);
    } else {
      form.hidden = false;
      renderStudents();
    }
  }
} catch {
  data = null;
  showMessage("Student details could not be loaded from this browser.", true);
}

form.onsubmit = (event) => {
  event.preventDefault();
  if (!data) return;

  const fields = new FormData(form);
  const student = {
    roll: fields.get("roll").trim(),
    name: fields.get("name").trim(),
    cls: fields.get("cls").trim(),
    dob: fields.get("dob"),
  };
  if (data.students.some((existing) => existing.roll === student.roll)) {
    formError.textContent = "That roll number already exists.";
    formError.hidden = false;
    return;
  }

  const nextData = {
    ...data,
    students: [...data.students, student].sort((a, b) =>
      a.roll.localeCompare(b.roll, undefined, { numeric: true })),
  };
  try {
    localStorage.setItem("examdesk-v1", JSON.stringify(nextData));
  } catch {
    formError.textContent = "Could not save the student details in this browser.";
    formError.hidden = false;
    return;
  }

  data = nextData;
  form.reset();
  formError.hidden = true;
  renderStudents();
  showMessage("Student added.");
};
