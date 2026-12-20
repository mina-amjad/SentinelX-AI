import type {
  DashboardSummary,
  Incident,
  InvestigationDetail,
  SecurityEvent,
} from "@/types/api";

/**
 * Sample data used ONLY when `?demo=1` is explicitly set in the URL.
 * The demo is generated in memory and does not write to the API.
 */
export function buildDemoPayload(): {
  summary: DashboardSummary;
  incidents: Incident[];
  incidentsTotal: number;
  events: SecurityEvent[];
  eventsTotal: number;
  investigation: InvestigationDetail;
} {
  const now = Date.now();
  const iso = (minsAgo: number) => new Date(now - minsAgo * 60_000).toISOString();

  const incidents: Incident[] = [
    {
      id: "demo-inc-1",
      title: "SSH Brute Force Against Bastion Host",
      summary: "Multiple failed SSH logins followed by root probe.",
      status: "pending_approval",
      severity: "critical",
      risk_score: 88,
      confidence_score: 0.91,
      first_seen_at: iso(120),
      last_seen_at: iso(8),
      closed_at: null,
      created_at: iso(120),
      updated_at: iso(8),
    },
    {
      id: "demo-inc-2",
      title: "Sudo Privilege Escalation Attempt",
      summary: "Unexpected sudo execution on db-node-01.",
      status: "investigating",
      severity: "high",
      risk_score: 72,
      confidence_score: 0.84,
      first_seen_at: iso(240),
      last_seen_at: iso(35),
      closed_at: null,
      created_at: iso(240),
      updated_at: iso(35),
    },
    {
      id: "demo-inc-3",
      title: "Port Scan From External Host",
      summary: "Sequential port probes on perimeter.",
      status: "open",
      severity: "medium",
      risk_score: 48,
      confidence_score: 0.76,
      first_seen_at: iso(360),
      last_seen_at: iso(90),
      closed_at: null,
      created_at: iso(360),
      updated_at: iso(90),
    },
    {
      id: "demo-inc-4",
      title: "Anomalous Outbound DNS Query",
      summary: "High-entropy DNS lookup.",
      status: "open",
      severity: "medium",
      risk_score: 41,
      confidence_score: 0.68,
      first_seen_at: iso(500),
      last_seen_at: iso(180),
      closed_at: null,
      created_at: iso(500),
      updated_at: iso(180),
    },
    {
      id: "demo-inc-5",
      title: "Resolved Policy Check",
      summary: "Closed baseline check.",
      status: "closed",
      severity: "low",
      risk_score: 18,
      confidence_score: 0.6,
      first_seen_at: iso(900),
      last_seen_at: iso(600),
      closed_at: iso(580),
      created_at: iso(900),
      updated_at: iso(580),
    },
  ];

  const additionalCases: Array<[string, string, Incident["severity"], Incident["status"], number, number]> = [
    ["Unexpected role change", "A service account received a new administrative role.", "critical", "investigating", 94, 2],
    ["Repeated VPN sign-in failures", "The same account failed authentication across two gateways.", "high", "pending_approval", 76, 5],
    ["Blocked outbound transfer", "The web gateway blocked a transfer outside the approved destination list.", "high", "contained", 70, 19],
    ["Endpoint protection paused", "A workstation stopped reporting its protection status.", "medium", "investigating", 53, 48],
    ["New device enrolled", "An unfamiliar device enrolled during a scheduled maintenance window.", "low", "closed", 22, 64],
    ["Service account used interactively", "An application identity started a desktop session.", "medium", "open", 58, 80],
    ["Firewall policy restored", "The network team confirmed the previous baseline was restored.", "low", "closed", 16, 180],
  ];
  additionalCases.forEach(([title, description, severity, status, score, minutes], index) => {
    incidents.push({
      id: `demo-case-${index+1}`, title, summary: description, severity, status,
      risk_score: score, confidence_score: .73 + index*.03,
      first_seen_at: iso(minutes+25), last_seen_at: iso(minutes),
      created_at: iso(minutes+25), updated_at: iso(minutes),
      closed_at: status === "closed" ? iso(minutes) : null,
    });
  });
  incidents.sort((a,b)=> b.last_seen_at.localeCompare(a.last_seen_at));

  const eventKinds = [
    { host:"bastion-01", category:"authentication_failure", description:"SSH sign-in denied", level:9 },
    { host:"db-node-01", category:"privilege_change", description:"Elevated role requested", level:12 },
    { host:"vpn-gw-02", category:"authentication_failure", description:"VPN authentication failed", level:8 },
    { host:"web-proxy", category:"policy_violation", description:"Outbound transfer blocked", level:10 },
    { host:"dns-edge", category:"dns", description:"Unusual DNS query volume", level:6 },
    { host:"endpoint-07", category:"endpoint_health", description:"Protection heartbeat restored", level:3 },
  ];
  // Newest hour first. Peaks and quiet intervals make the rolling charts readable.
  const hourlyVolume = [31,18,22,47,24,12,8,5,7,12,19,28,42,35,21,14,9,13,22,31,17,11,8,14];
  const sources = ["198.51.100.42","203.0.113.19","192.0.2.8","198.51.100.73","203.0.113.51"];
  const events: SecurityEvent[] = [];
  hourlyVolume.forEach((count,hour) => {
    for (let sample=0; sample<count; sample++) {
      const index=events.length;
      const kindIndex=(index + Math.floor(index/7)) % eventKinds.length;
      const kind=eventKinds[kindIndex];
      const age=hour*60 + (sample+.5)*60/count;
      events.push({
        id:`demo-ev-${index+1}`, external_event_id:`wazuh-demo-${index+1}`, source:"wazuh",
        agent_id:String(kindIndex+1).padStart(3,"0"), agent_name:kind.host,
        rule_id:String(10001+kindIndex), rule_level:kind.level, rule_description:kind.description,
        src_ip:sources[index%sources.length], dst_ip:`10.0.1.${15+kindIndex}`,
        username:kindIndex===0 ? "admin" : null, event_category:kind.category,
        occurred_at:iso(age), ingested_at:iso(age-.02),
      });
    }
  });
  const severityCounts: Record<string,number> = {low:0,medium:0,high:0,critical:0};
  for (const incident of incidents) severityCounts[incident.severity]++;
  const summary: DashboardSummary = {
    open_incidents: incidents.filter(incident=>incident.status!=="closed").length,
    critical_count: severityCounts.critical,
    events_24h: events.length,
    pending_approvals: incidents.filter(incident=>incident.status==="pending_approval").length,
    severity_distribution: severityCounts,
    mitre_top_tactics: [
      { tactic:"Credential Access", count:4 }, { tactic:"Privilege Escalation", count:3 },
      { tactic:"Discovery", count:2 }, { tactic:"Collection", count:1 },
    ],
  };

  const investigation: InvestigationDetail = {
    id: "demo-inv-1",
    incident_id: "demo-inc-1",
    status: "completed",
    executive_summary: "Correlated SSH brute-force activity targeting bastion-01.",
    limitations: [],
    evidence_sufficient: true,
    agent_runs: [],
    evidence: [],
    attack_techniques: [
      {
        id: "demo-t1",
        tactic: "Credential Access",
        technique_id: "T1110",
        technique_name: "Brute Force",
        confidence: 0.91,
        evidence_ids: ["demo-ev-1"],
        rationale: "Repeated SSH authentication failures from 198.51.100.42.",
      },
      {
        id: "demo-t2",
        tactic: "Privilege Escalation",
        technique_id: "T1068",
        technique_name: "Exploitation for Privilege Escalation",
        confidence: 0.74,
        evidence_ids: ["demo-ev-2"],
        rationale: "Follow-up sudo attempt observed.",
      },
    ],
    response_actions: [],
  };

  return {
    summary,
    incidents,
    incidentsTotal: incidents.length,
    events,
    eventsTotal: events.length,
    investigation,
  };
}
