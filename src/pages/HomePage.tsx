export default function HomePage() {
  return (
    <div className="max-w-3xl">
      <h2 className="text-2xl font-semibold mb-2">Bem-vindo</h2>
      <p className="text-text-dim mb-6">
        Loot tracker para Path of Exile 2 — versão 0.5.
      </p>
      <div className="bg-surface border border-border rounded-lg p-5">
        <h3 className="font-medium mb-2">Próximo passo</h3>
        <p className="text-sm text-text-dim">
          Vá em <span className="text-accent">Settings</span> para conectar sua conta GGG com o POESESSID.
        </p>
      </div>
    </div>
  )
}
