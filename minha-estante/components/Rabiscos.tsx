/* Ilustrações de caderno nas laterais da tela Início (só em telas largas). Puramente decorativo. */
export default function Rabiscos() {
  return (
    <div className="rabiscos" aria-hidden>
      <img className="rab-livros" src="/ilustracoes/livros.webp" alt="" width={190} height={150} loading="lazy" decoding="async" />
      <img className="rab-flores" src="/ilustracoes/flores.webp" alt="" width={110} height={160} loading="lazy" decoding="async" />
      <img className="rab-brilho" src="/ilustracoes/brilhos.webp" alt="" width={52} height={50} loading="lazy" decoding="async" />
      <p className="rab-frase">“Livros são portas para outros mundos.”</p>
    </div>
  );
}
