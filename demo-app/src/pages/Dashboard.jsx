export default function Dashboard() {
  return (
    <div>
      <div className="dashboard-header">
        <h1>Welcome, Test User 👋</h1>
        <p>Here's your account overview</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Balance</div>
          <div className="stat-value">$12,450</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Income</div>
          <div className="stat-value" style={{ color: '#38a169' }}>+$3,200</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Expenses</div>
          <div className="stat-value" style={{ color: '#e53e3e' }}>-$1,850</div>
        </div>
      </div>

      <div className="transaction-list">
        <h2>Recent Transactions</h2>
        {[
          { name: 'Netflix Subscription', date: 'Mar 10, 2026', amount: -15.99 },
          { name: 'Salary Deposit', date: 'Mar 1, 2026', amount: 3200.00 },
          { name: 'Grocery Store', date: 'Feb 28, 2026', amount: -89.50 },
          { name: 'Electric Bill', date: 'Feb 25, 2026', amount: -125.00 },
          { name: 'Freelance Payment', date: 'Feb 20, 2026', amount: 850.00 },
        ].map((tx, i) => (
          <div key={i} className="transaction-item">
            <div>
              <div className="transaction-name">{tx.name}</div>
              <div className="transaction-date">{tx.date}</div>
            </div>
            <div className={`transaction-amount ${tx.amount >= 0 ? 'positive' : 'negative'}`}>
              {tx.amount >= 0 ? '+' : ''}{tx.amount.toFixed(2)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
