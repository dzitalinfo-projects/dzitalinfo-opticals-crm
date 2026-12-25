export default function Header({ user, onLogout }) {
  return (
    <header className="bg-slate-800 text-white p-4 flex justify-between items-center">
      <h1 className="text-xl font-bold">Dzitalinfo Opticals</h1>
      <div className="flex items-center gap-4">
        <span>{user?.full_name}</span>
        <button 
          onClick={onLogout} 
          className="bg-red-500 hover:bg-red-600 px-3 py-1 rounded text-sm"
        >
          Logout
        </button>
      </div>
    </header>
  );
}