/**
 * GreetingProps Interface — Properties für die Greeting-Komponente
 */
interface GreetingProps {
  name: string;
}

/**
 * Greeting Komponente — Zeigt eine personalisierte Begrüßung an
 * 
 * @param name Benutzername für Begrüßung
 */
export default function Greeting({ name }: GreetingProps) {
  return (
    <h2 className="text-primary fw-bold">
      Hallo, {name}! 👋
    </h2>
  );
}
