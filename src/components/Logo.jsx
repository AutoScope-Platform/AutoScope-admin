/** The AutoScope pin logo from the mobile app, with the wordmark beside it. */
export default function Logo({ sub = 'Admin' }) {
  return (
    <span className="logo">
      <img src="/logo-mark.png" alt="" width="34" height="34" />
      <span className="logo-name">
        AutoScope
        {sub && <small>{sub}</small>}
      </span>
    </span>
  );
}
