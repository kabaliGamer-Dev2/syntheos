/**
 * First focusable element in the DOM. Keeps its href for semantics but moves
 * focus directly so it cannot trigger the hash router's route parsing.
 */
export default function SkipLink() {
  return (
    <a
      className="if-skip"
      href="#main"
      onClick={(event) => {
        event.preventDefault();
        const main = document.getElementById("main");
        if (main) {
          main.focus();
          window.scrollTo(0, 0);
        }
      }}
    >
      Skip to content
    </a>
  );
}
