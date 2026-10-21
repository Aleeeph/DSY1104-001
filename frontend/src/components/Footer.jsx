export default function Footer() {
  return (
    <footer className="sv-footer mt-auto py-4">
      <div className="container d-flex flex-column flex-md-row justify-content-between gap-2 small">
        <span>© {new Date().getFullYear()} Sonido Vivo · Instrumentos y equipos musicales · Viña del Mar</span>
        <span>Proyecto académico DSY1104 · Desarrollo Full Stack II</span>
      </div>
    </footer>
  );
}
