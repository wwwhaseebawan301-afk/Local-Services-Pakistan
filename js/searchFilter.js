export function createSearchState() {
  return {
    query: "",
    categoryId: null,
    categoryLabel: ""
  };
}

export function attachSearchListener(inputElement, state, onUpdate) {
  if (!inputElement) return;

  inputElement.addEventListener("input", (event) => {
    state.query = event.target.value.trim();
    if (typeof onUpdate === "function") {
      onUpdate({ ...state });
    }
  });
}
