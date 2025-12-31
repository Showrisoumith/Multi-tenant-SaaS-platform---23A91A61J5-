const getDashboardStats = async (req, res) => {
  try {
    // Check every possible name for the tenant ID in the user object
    const tenantId = req.user.tenant_id || req.user.tenantId || req.user.id;
    const role = req.user.role;

    console.log(`User Role: ${role}, Detected Tenant ID: ${tenantId}`);

    if (role === 'super_admin') {
      const stats = await pool.query(`
        SELECT
          (SELECT COUNT(*)::int FROM tenants) as "totalTenants",
          (SELECT COUNT(*)::int FROM projects) as "totalProjects",
          (SELECT COUNT(*)::int FROM users) as "totalUsers",
          (SELECT COUNT(*)::int FROM tasks) as "totalTasks"
      `);
      return res.json({ success: true, data: stats.rows[0] });
    }

    // If we get here and there is no tenantId, we must stop to prevent leaked data
    if (!tenantId) {
      return res.status(400).json({ success: false, message: "Tenant identification failed" });
    }

    const result = await pool.query(
      `SELECT 
        (SELECT COUNT(*)::int FROM projects WHERE tenant_id = $1) AS "totalProjects",
        (SELECT COUNT(*)::int FROM tasks WHERE tenant_id = $1) AS "totalTasks",
        (SELECT COUNT(*)::int FROM tasks WHERE tenant_id = $1 AND status = 'completed') AS "completedTasks",
        (SELECT COUNT(*)::int FROM tasks WHERE tenant_id = $1 AND status != 'completed') AS "pendingTasks"`,
      [tenantId]
    );

    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error("Dashboard stats error:", error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};