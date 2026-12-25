/**
 * CodeExampleProps Interface — Properties für die Code-Beispiel-Komponente
 */
interface CodeExampleProps {
  title: string;
  code: string;
}

/**
 * CodeExample Komponente — Zeigt formatiertes Code-Snippet mit optionalem Titel an
 * Verwendet <pre> Tag für Monospace-Font und Zeilenumbruch-Erhältung
 */
export default function CodeExample({ title, code }: CodeExampleProps) {
  return (
    <div>
      {title && <h6 className="text-muted mb-2">{title}</h6>}
      <pre className="bg-dark text-light p-3 rounded overflow-auto">
        <code style={{ fontSize: "0.85rem" }}>{code}</code>
      </pre>
    </div>
  );
}
