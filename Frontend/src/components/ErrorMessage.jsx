import { Link } from "react-router-dom";

export default function ErrorMessage({ error }) {
  return (
    <div className="bg-red-100 text-red-700 p-4 rounded" role="alert">
      {error.message}
      {error.status === 401 && (
        <Link to="/login" className="ml-3 underline">
          Log in
        </Link>
      )}
    </div>
  );
}
