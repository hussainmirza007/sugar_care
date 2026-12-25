export default function ErrorBox({ message }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-lg border border-alert/30 bg-red-50 px-3 py-2 text-sm text-alert">
      {message}
    </p>
  );
}
