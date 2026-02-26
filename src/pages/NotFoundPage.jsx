import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-black flex flex-col items-center justify-center text-white">
      <h1 className="text-8xl font-bold text-primary">404</h1>
      <p className="text-2xl mt-4">Page not found</p>
      <Link
        to="/"
        className="mt-8 bg-primary text-black px-8 py-3 rounded-full font-bold hover:bg-primary-hover transition-colors"
      >
        Go Home
      </Link>
    </div>
  );
}
