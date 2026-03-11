import { UsersIcon } from "../components/Icons";
import { DataTable } from "../components/DataTable";
import type { User } from "../types";

type UsersPageProps = {
  users: User[];
};

const formatDate = (value?: string) => {
  if (!value) {
    return "Recently";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Recently";
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(date);
};

export const UsersPage = ({ users }: UsersPageProps) => {
  const premiumUsers = users.filter((user) => user.subscriptionStatus.toLowerCase() === "active").length;
  const adminUsers = users.filter((user) => user.role.toLowerCase() === "admin").length;
  const freeUsers = Math.max(users.length - premiumUsers, 0);

  return (
    <section className="stack">
      <section className="insight-grid">
        <article className="panel compact-stat">
          <div className="quick-icon tone-blue">
            <UsersIcon className="icon" />
          </div>
          <div>
            <strong>{users.length}</strong>
            <span>Total users</span>
          </div>
        </article>
        <article className="panel compact-stat">
          <div className="quick-icon tone-mint">
            <UsersIcon className="icon" />
          </div>
          <div>
            <strong>{premiumUsers}</strong>
            <span>Premium users</span>
          </div>
        </article>
        <article className="panel compact-stat">
          <div className="quick-icon tone-amber">
            <UsersIcon className="icon" />
          </div>
          <div>
            <strong>{freeUsers}</strong>
            <span>Free users</span>
          </div>
        </article>
        <article className="panel compact-stat">
          <div className="quick-icon tone-violet">
            <UsersIcon className="icon" />
          </div>
          <div>
            <strong>{adminUsers}</strong>
            <span>Admin accounts</span>
          </div>
        </article>
      </section>

      <section className="panel stack records-panel">
        <div className="section-header section-header-compact">
          <div>
            <h3 className="section-title-compact">Users List</h3>
          </div>
        </div>
        <DataTable
          columns={["User", "Role", "Subscription", "Joined"]}
          emptyMessage="No users available yet."
          rows={users.map((user) => [
            <div className="user-cell" key={`${user.id}-identity`}>
              <div className="user-avatar">{user.name.slice(0, 2).toUpperCase()}</div>
              <div>
                <strong>{user.name}</strong>
                <span>{user.email}</span>
              </div>
            </div>,
            <span className="table-badge neutral" key={`${user.id}-role`}>
              {user.role}
            </span>,
            <span
              className={user.subscriptionStatus.toLowerCase() === "active" ? "table-badge success" : "table-badge"}
              key={`${user.id}-subscription`}
            >
              {user.subscriptionStatus}
            </span>,
            formatDate(user.createdAt)
          ])}
        />
      </section>
    </section>
  );
};
