import { Link } from "react-router-dom";

export default function JoinTeamSection() {
  return (
    <section className="bg-black py-32 px-4 border-t border-dark-border relative overflow-hidden">
      <div className="absolute inset-0 z-0">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-primary/10 rounded-full blur-[120px] mix-blend-screen animate-pulse"></div>
      </div>

      <div className="relative z-10 max-w-4xl mx-auto text-center bg-dark-elevated border border-dark-border rounded-[3rem] p-16 md:p-24 shadow-2xl overflow-hidden group">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

        <h2 className="text-5xl md:text-6xl font-black text-white mb-6 tracking-tight relative z-10">
          Join our team!
        </h2>
        <p className="text-2xl text-primary font-medium mb-8 relative z-10">
          We're just getting started
        </p>
        <p className="text-xl text-muted max-w-2xl mx-auto mb-16 relative z-10">
          Choose what you're expert at, fill the form
        </p>

        <Link
          to="/team"
          className="inline-flex items-center justify-center px-10 py-5 rounded-full bg-primary text-black font-bold text-xl hover:bg-primary-hover hover:scale-105 transition-all shadow-[0_0_40px_rgba(181,254,83,0.4)] relative z-10"
        >
          Become an Editor →
        </Link>
      </div>
    </section>
  );
}
