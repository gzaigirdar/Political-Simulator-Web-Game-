// ============================================================
// GAME STATE
// ============================================================
const GameState = {
  player: null,
  congress: [],
  bills: [],
  turn: 0,
  actionsLeft: 3,
  maxActions: 3,
  logEntries: [],
  won: false,
  promises: [],
  pressureRelations: {}
};

const RANKS = [
  { name: "Freshman Representative", req: 0 },
  { name: "Junior Representative", req: 15 },
  { name: "Senior Representative", req: 30 },
  { name: "Committee Chair", req: 50 },
  { name: "Majority Whip", req: 75 },
  { name: "Minority Leader", req: 100 },
  { name: "Majority Leader", req: 125 },
  { name: "Speaker of the House", req: 150 }
];

// ============================================================
// BILL TEMPLATES with unique provisions per bill
// ============================================================
const BILL_TEMPLATES = {
  healthcare: [
    {
      name: "Universal Healthcare Access Act", left: 0.8, difficulty: 0.7,
      provisions: [
        { id: 'uh_1', name: 'Medicare-for-All Expansion', desc: 'Expands Medicare coverage to all citizens with no premium', type: 'policy', leftEffect: 0.12, rightEffect: -0.12, difficultyMod: 0.08 },
        { id: 'uh_2', name: 'Community Health Center Funding', desc: 'Allocates federal grants to community health centers nationwide', type: 'funding', defaultAmount: 400, minAmount: 100, maxAmount: 800, leftEffect: 0.06, rightEffect: -0.03, difficultyMod: 0.04 },
        { id: 'uh_3', name: 'Preventive Care Mandate', desc: 'Requires insurance to cover all preventive services without copay', type: 'policy', leftEffect: 0.08, rightEffect: -0.05, difficultyMod: 0.03 },
        { id: 'uh_4', name: 'Rural Hospital Stabilization Fund', desc: 'Emergency funding to prevent rural hospital closures', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'uh_5', name: 'Prescription Drug Price Caps', desc: 'Sets maximum prices on essential life-saving medications', type: 'policy', leftEffect: 0.10, rightEffect: -0.10, difficultyMod: 0.06 }
      ]
    },
    {
      name: "Patient Protection and Care Act", left: 0.6, difficulty: 0.5,
      provisions: [
        { id: 'pp_1', name: 'Medical Debt Forgiveness Program', desc: 'Forgives medical debt for households below 200% poverty line', type: 'funding', defaultAmount: 250, minAmount: 100, maxAmount: 500, leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.04 },
        { id: 'pp_2', name: 'Patient Bill of Rights', desc: 'Codifies patient protections against surprise billing and denial of care', type: 'policy', leftEffect: 0.06, rightEffect: 0.02, difficultyMod: 0.02 },
        { id: 'pp_3', name: 'Mental Health Parity Enforcement', desc: 'Strengthens enforcement of mental health coverage requirements', type: 'policy', leftEffect: 0.07, rightEffect: 0.03, difficultyMod: 0.03 },
        { id: 'pp_4', name: 'Health Insurance Subsidy Expansion', desc: 'Expands premium subsidies for middle-income families', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: 0.06, rightEffect: -0.02, difficultyMod: 0.05 }
      ]
    },
    {
      name: "Prescription Drug Price Relief Act", left: 0.5, difficulty: 0.4,
      provisions: [
        { id: 'dr_1', name: 'Medicare Drug Price Negotiation', desc: 'Allows Medicare to directly negotiate drug prices with manufacturers', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'dr_2', name: 'Generic Drug Fast-Track Program', desc: 'Expedites FDA approval of generic alternatives to expensive drugs', type: 'policy', leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.02 },
        { id: 'dr_3', name: 'Prescription Drug Importation', desc: 'Allows safe importation of prescription drugs from Canada and Europe', type: 'policy', leftEffect: 0.05, rightEffect: 0.03, difficultyMod: 0.03 },
        { id: 'dr_4', name: 'Drug Research & Development Grants', desc: 'Federal grants for research into rare and neglected diseases', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.03, rightEffect: 0.05, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Rural Healthcare Improvement Act", left: 0.3, difficulty: 0.3,
      provisions: [
        { id: 'rh_1', name: 'Community Health Center Grant Program', desc: 'Establishes $500M in grants for community health centers in rural areas', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.04 },
        { id: 'rh_2', name: 'Rural Telemedicine Infrastructure', desc: 'Funds broadband and telemedicine equipment for rural hospitals', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'rh_3', name: 'Free Prescription Drug Distribution', desc: 'Provides free essential medications to uninsured rural residents', type: 'policy', leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.05 },
        { id: 'rh_4', name: 'Medical Student Loan Forgiveness', desc: 'Forgives student loans for doctors serving in rural areas for 5+ years', type: 'policy', leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'rh_5', name: 'Mobile Health Clinic Deployment', desc: 'Deploys mobile health clinics to underserved rural communities', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.06, rightEffect: 0.02, difficultyMod: 0.03 }
      ]
    }
  ],
  defense: [
    {
      name: "National Defense Modernization Act", left: -0.2, difficulty: 0.5,
      provisions: [
        { id: 'nd_1', name: 'Next-Generation Weapons Systems', desc: 'Funds development of next-generation fighter aircraft and naval vessels', type: 'funding', defaultAmount: 800, minAmount: 400, maxAmount: 1500, leftEffect: -0.06, rightEffect: 0.10, difficultyMod: 0.05 },
        { id: 'nd_2', name: 'Cyber Warfare Command Expansion', desc: 'Expands U.S. Cyber Command capabilities and personnel', type: 'policy', leftEffect: -0.03, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'nd_3', name: 'Military Base Infrastructure Upgrades', desc: 'Modernizes aging military base facilities and housing', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: -0.02, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'nd_4', name: 'Space Force Readiness Program', desc: 'Funding for space-based defense systems and satellite protection', type: 'policy', leftEffect: -0.08, rightEffect: 0.08, difficultyMod: 0.04 }
      ]
    },
    {
      name: "Military Veterans Benefits Expansion Act", left: 0.1, difficulty: 0.3,
      provisions: [
        { id: 'vb_1', name: 'Veterans Healthcare Access Expansion', desc: 'Expands VA healthcare eligibility to all veterans regardless of discharge status', type: 'policy', leftEffect: 0.06, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'vb_2', name: 'Veterans Housing Assistance', desc: 'Provides housing vouchers and down-payment assistance for veterans', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.04 },
        { id: 'vb_3', name: 'GI Bill Education Benefit Expansion', desc: 'Expands GI Bill benefits to cover trade schools and apprenticeships', type: 'policy', leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.02 },
        { id: 'vb_4', name: 'Veterans Mental Health Services', desc: 'Expands mental health counseling and suicide prevention programs', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Border Security Funding Act", left: -0.5, difficulty: 0.5,
      provisions: [
        { id: 'bs_1', name: 'Border Wall Construction', desc: 'Funding for completion of physical barriers along the southern border', type: 'funding', defaultAmount: 600, minAmount: 300, maxAmount: 1200, leftEffect: -0.12, rightEffect: 0.10, difficultyMod: 0.06 },
        { id: 'bs_2', name: 'Customs and Border Patrol Hiring', desc: 'Funding to hire and train additional Border Patrol agents', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: -0.08, rightEffect: 0.08, difficultyMod: 0.04 },
        { id: 'bs_3', name: 'Surveillance Technology Deployment', desc: 'Deploys drones, sensors, and radar technology along the border', type: 'policy', leftEffect: -0.06, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'bs_4', name: 'Port of Entry Modernization', desc: 'Upgrades inspection technology and infrastructure at legal ports of entry', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: -0.02, rightEffect: 0.05, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Cybersecurity Enhancement Act", left: -0.1, difficulty: 0.4,
      provisions: [
        { id: 'cy_1', name: 'Critical Infrastructure Protection', desc: 'Mandates cybersecurity standards for power grids and water systems', type: 'policy', leftEffect: 0.03, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'cy_2', name: 'National Cyber Defense Fund', desc: 'Creates a rapid-response fund for cyber attack mitigation', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: -0.02, rightEffect: 0.06, difficultyMod: 0.04 },
        { id: 'cy_3', name: 'Cybersecurity Workforce Training', desc: 'Funds training programs for cybersecurity professionals', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.04, rightEffect: 0.04, difficultyMod: 0.02 },
        { id: 'cy_4', name: 'Data Breach Notification Standards', desc: 'Establishes federal requirements for data breach notifications', type: 'policy', leftEffect: 0.05, rightEffect: 0.02, difficultyMod: 0.02 }
      ]
    }
  ],
  education: [
    {
      name: "Student Loan Reform Act", left: 0.6, difficulty: 0.6,
      provisions: [
        { id: 'sl_1', name: 'Student Loan Forgiveness Program', desc: 'Forgives up to $50,000 in federal student loan debt per borrower', type: 'funding', defaultAmount: 600, minAmount: 200, maxAmount: 1200, leftEffect: 0.12, rightEffect: -0.10, difficultyMod: 0.07 },
        { id: 'sl_2', name: 'Interest Rate Cap on Student Loans', desc: 'Caps federal student loan interest rates at 4%', type: 'policy', leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'sl_3', name: 'Income-Driven Repayment Expansion', desc: 'Expands income-driven repayment to cap payments at 5% of income', type: 'policy', leftEffect: 0.06, rightEffect: -0.02, difficultyMod: 0.03 },
        { id: 'sl_4', name: 'Free Community College Program', desc: 'Provides two years of free community college for all students', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.10, rightEffect: -0.06, difficultyMod: 0.05 }
      ]
    },
    {
      name: "Public School Funding Act", left: 0.5, difficulty: 0.4,
      provisions: [
        { id: 'ps_1', name: 'Title I Funding Increase', desc: 'Increases federal Title I funding for low-income school districts', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: 0.08, rightEffect: -0.03, difficultyMod: 0.04 },
        { id: 'ps_2', name: 'Teacher Salary Enhancement', desc: 'Provides federal grants to raise minimum teacher salary to $60,000', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.07, rightEffect: -0.04, difficultyMod: 0.05 },
        { id: 'ps_3', name: 'School Infrastructure Modernization', desc: 'Funds repairs and upgrades for aging public school buildings', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: 0.05, rightEffect: 0.03, difficultyMod: 0.03 },
        { id: 'ps_4', name: 'Universal Pre-K Program', desc: 'Establishes federally funded pre-kindergarten for all 4-year-olds', type: 'policy', leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.04 }
      ]
    },
    {
      name: "Vocational Training Expansion Act", left: 0.2, difficulty: 0.3,
      provisions: [
        { id: 'vt_1', name: 'Trade School Grant Program', desc: 'Federal grants for students enrolling in accredited trade schools', type: 'funding', defaultAmount: 300, minAmount: 150, maxAmount: 600, leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'vt_2', name: 'Apprenticeship Tax Credit', desc: 'Tax credits for businesses that offer registered apprenticeship programs', type: 'policy', leftEffect: 0.02, rightEffect: 0.06, difficultyMod: 0.02 },
        { id: 'vt_3', name: 'Vocational Equipment Modernization', desc: 'Funding to update equipment at vocational and technical schools', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.03, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'vt_4', name: 'High School Career Pathways', desc: 'Creates federal grants for high school career and technical education programs', type: 'policy', leftEffect: 0.03, rightEffect: 0.04, difficultyMod: 0.02 }
      ]
    },
    {
      name: "STEM Education Investment Act", left: 0.1, difficulty: 0.3,
      provisions: [
        { id: 'st_1', name: 'STEM Teacher Recruitment Program', desc: 'Scholarship and loan forgiveness for STEM teachers in underserved areas', type: 'funding', defaultAmount: 250, minAmount: 100, maxAmount: 500, leftEffect: 0.04, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'st_2', name: 'School Technology Grant Program', desc: 'Provides grants for computer labs and STEM equipment in K-12 schools', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.03, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'st_3', name: 'National Science Fair Expansion', desc: 'Federal funding for regional and national science competitions', type: 'policy', leftEffect: 0.02, rightEffect: 0.03, difficultyMod: 0.01 },
        { id: 'st_4', name: 'University Research Partnerships', desc: 'Grants for university-industry STEM research collaborations', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.02, rightEffect: 0.04, difficultyMod: 0.02 }
      ]
    }
  ],
  taxes: [
    {
      name: "Middle Class Tax Relief Act", left: 0.5, difficulty: 0.6,
      provisions: [
        { id: 'mc_1', name: 'Middle Class Tax Rate Reduction', desc: 'Reduces tax rate for households earning $50,000-$200,000 by 3%', type: 'policy', leftEffect: 0.06, rightEffect: 0.04, difficultyMod: 0.04 },
        { id: 'mc_2', name: 'Child Tax Credit Expansion', desc: 'Expands child tax credit to $4,000 per child', type: 'policy', leftEffect: 0.08, rightEffect: -0.02, difficultyMod: 0.04 },
        { id: 'mc_3', name: 'Earned Income Tax Credit Enhancement', desc: 'Expands EITC for working families without children', type: 'policy', leftEffect: 0.07, rightEffect: -0.03, difficultyMod: 0.03 },
        { id: 'mc_4', name: 'Property Tax Relief Fund', desc: 'Federal grants to offset property taxes for middle-income homeowners', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.05, rightEffect: 0.04, difficultyMod: 0.04 }
      ]
    },
    {
      name: "Corporate Tax Fairness Act", left: 0.7, difficulty: 0.6,
      provisions: [
        { id: 'ct_1', name: 'Corporate Minimum Tax', desc: 'Establishes 15% minimum tax on corporate profits over $100M', type: 'policy', leftEffect: 0.10, rightEffect: -0.10, difficultyMod: 0.05 },
        { id: 'ct_2', name: 'Stock Buyback Tax', desc: 'Imposes 4% excise tax on corporate stock buybacks', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.03 },
        { id: 'ct_3', name: 'Offshore Profit Repatriation Incentive', desc: 'Tax incentives for repatriating offshore corporate profits', type: 'policy', leftEffect: 0.02, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'ct_4', name: 'Small Business Tax Deduction Increase', desc: 'Increases Section 179 deduction limit for small business equipment', type: 'policy', leftEffect: 0.03, rightEffect: 0.06, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Tax Cuts for Job Growth Act", left: -0.6, difficulty: 0.5,
      provisions: [
        { id: 'tj_1', name: 'Corporate Tax Rate Reduction', desc: 'Reduces corporate income tax rate from 21% to 18%', type: 'policy', leftEffect: -0.08, rightEffect: 0.10, difficultyMod: 0.04 },
        { id: 'tj_2', name: 'Capital Gains Tax Indexing', desc: 'Indexes capital gains tax to inflation for long-term investments', type: 'policy', leftEffect: -0.06, rightEffect: 0.08, difficultyMod: 0.03 },
        { id: 'tj_3', name: 'Business Investment Accelerated Depreciation', desc: 'Allows full expensing of business equipment investments', type: 'policy', leftEffect: -0.04, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'tj_4', name: 'Payroll Tax Holiday for New Hires', desc: 'Suspends employer payroll taxes for new hires for 12 months', type: 'policy', leftEffect: -0.03, rightEffect: 0.05, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Wealth Equity Tax Act", left: 0.8, difficulty: 0.7,
      provisions: [
        { id: 'we_1', name: 'Wealth Tax on Ultra-High Net Worth', desc: 'Annual 2% tax on net worth exceeding $50 million', type: 'policy', leftEffect: 0.12, rightEffect: -0.14, difficultyMod: 0.07 },
        { id: 'we_2', name: 'Inheritance Tax Reform', desc: 'Lowers inheritance tax exemption to $3.5 million per individual', type: 'policy', leftEffect: 0.08, rightEffect: -0.08, difficultyMod: 0.05 },
        { id: 'we_3', name: 'Carried Interest Loophole Closure', desc: 'Taxes carried interest as ordinary income for investment managers', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'we_4', name: 'Tax Enforcement Enhancement', desc: 'Funding for IRS audits of high-income taxpayers', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.06, rightEffect: -0.04, difficultyMod: 0.03 }
      ]
    }
  ],
  environment: [
    {
      name: "Clean Energy Investment Act", left: 0.7, difficulty: 0.6,
      provisions: [
        { id: 'ce_1', name: 'Solar Energy Tax Credit Extension', desc: 'Extends and expands federal solar investment tax credit for 10 years', type: 'policy', leftEffect: 0.08, rightEffect: 0.02, difficultyMod: 0.04 },
        { id: 'ce_2', name: 'Wind Farm Development Grants', desc: 'Federal grants for offshore and onshore wind farm development', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.07, rightEffect: -0.02, difficultyMod: 0.05 },
        { id: 'ce_3', name: 'Battery Storage Research Program', desc: 'Funding for next-generation battery and grid storage technology', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.05, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'ce_4', name: 'Green Jobs Training Corps', desc: 'Creates a federal program to train workers for clean energy jobs', type: 'funding', defaultAmount: 250, minAmount: 100, maxAmount: 500, leftEffect: 0.06, rightEffect: -0.02, difficultyMod: 0.03 },
        { id: 'ce_5', name: 'Electric Vehicle Charging Network', desc: 'National program to install EV charging stations along major highways', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: 0.05, rightEffect: 0.02, difficultyMod: 0.04 }
      ]
    },
    {
      name: "Carbon Emissions Reduction Act", left: 0.75, difficulty: 0.65,
      provisions: [
        { id: 'cr_1', name: 'Carbon Cap-and-Trade System', desc: 'Establishes a national cap-and-trade program for carbon emissions', type: 'policy', leftEffect: 0.10, rightEffect: -0.10, difficultyMod: 0.06 },
        { id: 'cr_2', name: 'Power Plant Emission Standards', desc: 'Sets strict emission standards for coal and natural gas power plants', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'cr_3', name: 'Carbon Capture Technology Fund', desc: 'Grants for development of carbon capture and sequestration technology', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: 0.04, rightEffect: 0.04, difficultyMod: 0.04 },
        { id: 'cr_4', name: 'Methane Emission Reduction Program', desc: 'Regulations to reduce methane leaks from oil and gas operations', type: 'policy', leftEffect: 0.06, rightEffect: -0.03, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Public Lands Protection Act", left: 0.5, difficulty: 0.4,
      provisions: [
        { id: 'pl_1', name: 'National Monument Expansion', desc: 'Designates 5 million acres of new national monuments', type: 'policy', leftEffect: 0.07, rightEffect: -0.05, difficultyMod: 0.04 },
        { id: 'pl_2', name: 'National Park Maintenance Fund', desc: 'Funding for deferred maintenance at national parks', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.03 },
        { id: 'pl_3', name: 'Wildlife Corridor Protection', desc: 'Creates protected wildlife corridors connecting federal lands', type: 'policy', leftEffect: 0.05, rightEffect: 0.02, difficultyMod: 0.02 },
        { id: 'pl_4', name: 'Public Lands Renewable Leasing', desc: 'Expands renewable energy development on public lands with environmental safeguards', type: 'policy', leftEffect: 0.03, rightEffect: 0.04, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Environmental Justice Act", left: 0.65, difficulty: 0.55,
      provisions: [
        { id: 'ej_1', name: 'Pollution Monitoring in Frontline Communities', desc: 'Mandates air and water quality monitoring in environmental justice communities', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'ej_2', name: 'Superfund Site Cleanup Acceleration', desc: 'Additional funding to accelerate cleanup of toxic waste sites', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.07, rightEffect: 0.03, difficultyMod: 0.05 },
        { id: 'ej_3', name: 'Environmental Review Requirements', desc: 'Requires environmental impact assessments for all federal projects', type: 'policy', leftEffect: 0.06, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'ej_4', name: 'Lead Pipe Replacement Program', desc: 'Federal program to replace lead water pipes in low-income communities', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: 0.07, rightEffect: 0.03, difficultyMod: 0.04 }
      ]
    }
  ],
  immigration: [
    {
      name: "Comprehensive Immigration Reform Act", left: 0.6, difficulty: 0.7,
      provisions: [
        { id: 'ir_1', name: 'Pathway to Citizenship', desc: 'Creates 8-year pathway to citizenship for undocumented immigrants', type: 'policy', leftEffect: 0.10, rightEffect: -0.10, difficultyMod: 0.06 },
        { id: 'ir_2', name: 'Border Security Technology Investment', desc: 'Funding for surveillance technology at ports of entry', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.02, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'ir_3', name: 'Family-Based Visa Expansion', desc: 'Increases family-based immigration visa numbers by 40%', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'ir_4', name: 'Employment Verification Modernization', desc: 'Updates E-Verify system with biometric verification', type: 'funding', defaultAmount: 150, minAmount: 50, maxAmount: 300, leftEffect: 0.03, rightEffect: 0.04, difficultyMod: 0.02 },
        { id: 'ir_5', name: 'Refugee Resettlement Program Expansion', desc: 'Increases annual refugee admissions cap to 125,000', type: 'policy', leftEffect: 0.08, rightEffect: -0.08, difficultyMod: 0.05 }
      ]
    },
    {
      name: "DACA Protection Act", left: 0.8, difficulty: 0.5,
      provisions: [
        { id: 'da_1', name: 'DACA Recipient Citizenship Pathway', desc: 'Permanent residency pathway for DACA recipients who meet requirements', type: 'policy', leftEffect: 0.10, rightEffect: -0.08, difficultyMod: 0.05 },
        { id: 'da_2', name: 'DACA Work Authorization Expansion', desc: 'Expands work authorization to include professional licensing', type: 'policy', leftEffect: 0.06, rightEffect: -0.03, difficultyMod: 0.02 },
        { id: 'da_3', name: 'DACA Education Grant Program', desc: 'Federal grants for DACA recipients pursuing higher education', type: 'funding', defaultAmount: 200, minAmount: 50, maxAmount: 400, leftEffect: 0.07, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'da_4', name: 'Legal Defense Fund for DACA', desc: 'Federal funding for legal representation for DACA recipients', type: 'funding', defaultAmount: 100, minAmount: 50, maxAmount: 200, leftEffect: 0.06, rightEffect: -0.05, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Border Wall Funding Act", left: -0.8, difficulty: 0.5,
      provisions: [
        { id: 'bw_1', name: 'Southern Border Wall Construction', desc: 'Funding for 500 additional miles of border wall system', type: 'funding', defaultAmount: 800, minAmount: 400, maxAmount: 1600, leftEffect: -0.12, rightEffect: 0.10, difficultyMod: 0.06 },
        { id: 'bw_2', name: 'Border Patrol Personnel Increase', desc: 'Authorizes hiring of 5,000 additional Border Patrol agents', type: 'policy', leftEffect: -0.08, rightEffect: 0.08, difficultyMod: 0.04 },
        { id: 'bw_3', name: 'Advanced Detection Technology', desc: 'Deploys ground sensors, radar towers, and drone surveillance systems', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: -0.06, rightEffect: 0.06, difficultyMod: 0.04 },
        { id: 'bw_4', name: 'Border Infrastructure Access Roads', desc: 'Constructs patrol access roads along border barrier system', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: -0.04, rightEffect: 0.04, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Merit-Based Immigration Act", left: -0.4, difficulty: 0.4,
      provisions: [
        { id: 'mb_1', name: 'Points-Based Immigration System', desc: 'Replaces family-based visas with merit-based points system', type: 'policy', leftEffect: -0.06, rightEffect: 0.08, difficultyMod: 0.04 },
        { id: 'mb_2', name: 'STEM Graduate Visa Preference', desc: 'Priority visas for STEM graduates of U.S. universities', type: 'policy', leftEffect: 0.02, rightEffect: 0.06, difficultyMod: 0.02 },
        { id: 'mb_3', name: 'Temporary Worker Program Expansion', desc: 'Expands H-1B and H-2B visa programs for skilled and seasonal workers', type: 'policy', leftEffect: 0.03, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'mb_4', name: 'English Proficiency Requirement', desc: 'Requires English proficiency for permanent residency applicants', type: 'policy', leftEffect: -0.03, rightEffect: 0.05, difficultyMod: 0.02 }
      ]
    }
  ],
  economy: [
    {
      name: "Infrastructure Investment Act", left: 0.2, difficulty: 0.3,
      provisions: [
        { id: 'in_1', name: 'Highway and Bridge Repair Fund', desc: 'Major funding for repair of structurally deficient bridges and highways', type: 'funding', defaultAmount: 600, minAmount: 300, maxAmount: 1200, leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.04 },
        { id: 'in_2', name: 'Public Transit Expansion Grants', desc: 'Grants for expanding bus rapid transit and light rail systems', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: 0.06, rightEffect: 0.02, difficultyMod: 0.04 },
        { id: 'in_3', name: 'Broadband Access for All', desc: 'National program to bring high-speed internet to underserved areas', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.05, rightEffect: 0.05, difficultyMod: 0.04 },
        { id: 'in_4', name: 'Clean Water Infrastructure', desc: 'Funding for water treatment plants and lead pipe replacement', type: 'funding', defaultAmount: 350, minAmount: 150, maxAmount: 700, leftEffect: 0.05, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'in_5', name: 'Railway Modernization Program', desc: 'High-speed rail development and Amtrak infrastructure upgrades', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.04, rightEffect: 0.03, difficultyMod: 0.03 }
      ]
    },
    {
      name: "Small Business Growth Act", left: 0.1, difficulty: 0.3,
      provisions: [
        { id: 'sb_1', name: 'Small Business Loan Fund', desc: 'Expands SBA loan programs with reduced interest rates for small businesses', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.04, rightEffect: 0.06, difficultyMod: 0.03 },
        { id: 'sb_2', name: 'Startup Tax Credit', desc: 'Tax credits for angel investors and venture capital in early-stage startups', type: 'policy', leftEffect: 0.02, rightEffect: 0.06, difficultyMod: 0.02 },
        { id: 'sb_3', name: 'Minority Business Development Program', desc: 'Grants and technical assistance for minority-owned businesses', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.06, rightEffect: 0.02, difficultyMod: 0.03 },
        { id: 'sb_4', name: 'Regulatory Burden Reduction', desc: 'Streamlines federal reporting requirements for businesses under 50 employees', type: 'policy', leftEffect: 0.01, rightEffect: 0.05, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Workers' Rights Protection Act", left: 0.5, difficulty: 0.5,
      provisions: [
        { id: 'wr_1', name: 'Federal Minimum Wage Increase', desc: 'Raises federal minimum wage to $15 per hour over 4 years', type: 'policy', leftEffect: 0.10, rightEffect: -0.08, difficultyMod: 0.05 },
        { id: 'wr_2', name: 'Paid Family Leave Program', desc: 'Establishes 12 weeks of paid family and medical leave', type: 'policy', leftEffect: 0.08, rightEffect: -0.04, difficultyMod: 0.04 },
        { id: 'wr_3', name: 'Union Organizing Protection', desc: 'Strengthens protections for workers organizing unions', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'wr_4', name: 'Workplace Safety Enforcement', desc: 'Increased funding and penalties for OSHA workplace safety violations', type: 'funding', defaultAmount: 150, minAmount: 50, maxAmount: 300, leftEffect: 0.05, rightEffect: -0.02, difficultyMod: 0.02 },
        { id: 'wr_5', name: 'Predictive Scheduling Requirements', desc: 'Requires employers to provide schedules 2 weeks in advance', type: 'policy', leftEffect: 0.05, rightEffect: -0.03, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Financial Reform Act", left: 0.4, difficulty: 0.4,
      provisions: [
        { id: 'fr_1', name: 'Banking Regulation Strengthening', desc: 'Reinforces Dodd-Frank regulations on large financial institutions', type: 'policy', leftEffect: 0.06, rightEffect: -0.04, difficultyMod: 0.04 },
        { id: 'fr_2', name: 'Consumer Financial Protection Expansion', desc: 'Expands CFPB authority over non-bank financial products', type: 'policy', leftEffect: 0.06, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'fr_3', name: 'Community Bank Lending Incentives', desc: 'Tax incentives for community banks that increase small business lending', type: 'policy', leftEffect: 0.03, rightEffect: 0.05, difficultyMod: 0.02 },
        { id: 'fr_4', name: 'Financial Literacy Education Program', desc: 'Federal funding for financial literacy programs in schools', type: 'funding', defaultAmount: 100, minAmount: 50, maxAmount: 200, leftEffect: 0.03, rightEffect: 0.03, difficultyMod: 0.01 }
      ]
    }
  ],
  social: [
    {
      name: "Gun Safety and Background Checks Act", left: 0.7, difficulty: 0.55,
      provisions: [
        { id: 'gs_1', name: 'Universal Background Checks', desc: 'Requires background checks on all firearm sales including private transactions', type: 'policy', leftEffect: 0.08, rightEffect: -0.06, difficultyMod: 0.04 },
        { id: 'gs_2', name: 'Assault Weapons Ban', desc: 'Bans sale and manufacture of assault weapons and high-capacity magazines', type: 'policy', leftEffect: 0.10, rightEffect: -0.10, difficultyMod: 0.06 },
        { id: 'gs_3', name: 'Red Flag Law Implementation', desc: 'Federal funding for states to implement extreme risk protection orders', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.06, rightEffect: -0.04, difficultyMod: 0.03 },
        { id: 'gs_4', name: 'Gun Violence Research Funding', desc: 'Federal funding for CDC research on gun violence prevention', type: 'funding', defaultAmount: 100, minAmount: 50, maxAmount: 200, leftEffect: 0.06, rightEffect: -0.02, difficultyMod: 0.02 },
        { id: 'gs_5', name: 'Safe Storage Requirements', desc: 'Federal requirements for safe firearm storage in households with minors', type: 'policy', leftEffect: 0.05, rightEffect: -0.03, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Criminal Justice Reform Act", left: 0.5, difficulty: 0.45,
      provisions: [
        { id: 'cj_1', name: 'Mandatory Minimum Sentencing Reform', desc: 'Reduces mandatory minimum sentences for non-violent drug offenses', type: 'policy', leftEffect: 0.08, rightEffect: -0.03, difficultyMod: 0.04 },
        { id: 'cj_2', name: 'Prison Rehabilitation Programs', desc: 'Funding for education and job training programs in federal prisons', type: 'funding', defaultAmount: 250, minAmount: 100, maxAmount: 500, leftEffect: 0.06, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'cj_3', name: 'Police Body Camera Mandate', desc: 'Requires federal law enforcement to wear body cameras', type: 'policy', leftEffect: 0.05, rightEffect: 0.02, difficultyMod: 0.02 },
        { id: 'cj_4', name: 'Bail Reform Standards', desc: 'Ends cash bail for non-violent federal offenses', type: 'policy', leftEffect: 0.07, rightEffect: -0.03, difficultyMod: 0.03 },
        { id: 'cj_5', name: 'Second Chance Employment Grants', desc: 'Grants for employers who hire formerly incarcerated individuals', type: 'funding', defaultAmount: 150, minAmount: 50, maxAmount: 300, leftEffect: 0.05, rightEffect: 0.03, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Civil Rights Enforcement Act", left: 0.65, difficulty: 0.5,
      provisions: [
        { id: 'cr_1', name: 'Voting Rights Act Restoration', desc: 'Restores full Voting Rights Act protections weakened by Supreme Court rulings', type: 'policy', leftEffect: 0.10, rightEffect: -0.08, difficultyMod: 0.05 },
        { id: 'cr_2', name: 'Hate Crimes Enforcement Expansion', desc: 'Expands federal hate crimes law to cover additional protected classes', type: 'policy', leftEffect: 0.08, rightEffect: -0.05, difficultyMod: 0.03 },
        { id: 'cr_3', name: 'Police Accountability Standards', desc: 'Establishes national use-of-force standards and misconduct database', type: 'policy', leftEffect: 0.07, rightEffect: -0.04, difficultyMod: 0.04 },
        { id: 'cr_4', name: 'Civil Rights Division Funding', desc: 'Increased funding for DOJ Civil Rights Division enforcement', type: 'funding', defaultAmount: 150, minAmount: 50, maxAmount: 300, leftEffect: 0.06, rightEffect: -0.03, difficultyMod: 0.02 }
      ]
    },
    {
      name: "Affordable Housing Act", left: 0.55, difficulty: 0.4,
      provisions: [
        { id: 'ah_1', name: 'Housing Voucher Expansion', desc: 'Expands Section 8 housing vouchers to cover all eligible households', type: 'funding', defaultAmount: 500, minAmount: 200, maxAmount: 1000, leftEffect: 0.08, rightEffect: -0.03, difficultyMod: 0.05 },
        { id: 'ah_2', name: 'Affordable Housing Construction Fund', desc: 'Federal grants for construction of affordable rental housing units', type: 'funding', defaultAmount: 400, minAmount: 200, maxAmount: 800, leftEffect: 0.06, rightEffect: 0.03, difficultyMod: 0.04 },
        { id: 'ah_3', name: 'Rent Control Incentive Program', desc: 'Federal incentives for states and cities implementing rent stabilization', type: 'policy', leftEffect: 0.07, rightEffect: -0.05, difficultyMod: 0.04 },
        { id: 'ah_4', name: 'First-Time Homebuyer Assistance', desc: 'Down-payment assistance grants for first-time homebuyers', type: 'funding', defaultAmount: 300, minAmount: 100, maxAmount: 600, leftEffect: 0.04, rightEffect: 0.04, difficultyMod: 0.03 },
        { id: 'ah_5', name: 'Homelessness Prevention Program', desc: 'Emergency rental assistance and supportive services for at-risk households', type: 'funding', defaultAmount: 200, minAmount: 100, maxAmount: 400, leftEffect: 0.06, rightEffect: 0.02, difficultyMod: 0.03 }
      ]
    }
  ]
};

const PERSONALITIES = [
  { type: "Principled", desc: "Votes based on conviction" },
  { type: "Loyal Party Member", desc: "Always follows party line" },
  { type: "Swing Voter", desc: "Cannot be predicted easily" },
  { type: "Corrupt", desc: "Can be swayed with favors" },
  { type: "Ambitious", desc: "Responsive to influence" },
  { type: "Ideological", desc: "Strongly aligned with party base" }
];

const RANDOM_EVENTS = [
  {
    title: "📰 BREAKING NEWS",
    headline: "National crisis grips the nation as economy faces uncertainty",
    effect: (g) => { g.player.approval = Math.max(10, g.player.approval - 5); return "Your approval drops as crisis uncertainty spreads."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Bipartisan coalition forms around infrastructure spending bill",
    effect: (g) => { return "Bipartisan support grows! Your influence in coalition building rises."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Scandal rocks the Capitol as ethics investigation launched",
    effect: (g) => {
      g.player.approval = Math.min(100, g.player.approval + 10);
      return "Scandal creates vacuum. Your relative approval rises.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Presidential address sets new tone for legislative session",
    effect: (g) => { return "The political climate shifts. New opportunities for legislation emerge."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Midterm election fears energize base voters nationwide",
    effect: (g) => {
      g.player.approval = Math.min(100, g.player.approval + 5);
      return "Base energized! Your approval among core supporters increases.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Supreme Court ruling reshapes political landscape",
    effect: (g) => { return "New legal precedents create legislative opportunities."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Mass protest movements demand congressional action",
    effect: (g) => {
      g.player.approval = Math.max(10, g.player.approval - 3);
      return "Public pressure intensifies. The political temperature rises.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Foreign policy crisis demands immediate congressional response",
    effect: (g) => { return "International events test legislative leadership."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Tech giant merger sparks antitrust debate in Washington",
    effect: (g) => { return "New regulatory questions dominate the political conversation."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Historic infrastructure bill gains momentum in both parties",
    effect: (g) => {
      g.player.influence = Math.min(200, g.player.influence + 5);
      return "Infrastructure focus creates opportunities for influence building.";
    }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Healthcare debate intensifies as costs spiral nationwide",
    effect: (g) => { return "Healthcare emerges as the defining issue of the session."; }
  },
  {
    title: "📰 BREAKING NEWS",
    headline: "Congressional approval ratings hit historic low",
    effect: (g) => {
      g.player.approval = Math.max(10, g.player.approval - 8);
      return "Public trust in government erodes. All members feel the pressure.";
    }
  }
];

const HEADLINES = [
  "📰 The Daily Chronicle: ",
  "📰 Washington Post: ",
  "📰 The Capitol Hill Reporter: ",
  "📰 National Times: ",
  "📰 The Federal Register: "
];

// ============================================================
// SPEECH TOPIC CATEGORIES
// ============================================================
const TOPIC_CATEGORIES = [
  { id: 'economy', name: 'Economy', emoji: '💰', desc: 'Jobs, growth, and fiscal policy', inflBonus: 1.3, repBonus: 0.7, appBonus: 1.0 },
  { id: 'healthcare', name: 'Healthcare', emoji: '🏥', desc: 'Access, costs, and public health', inflBonus: 0.8, repBonus: 1.0, appBonus: 1.2 },
  { id: 'education', name: 'Education', emoji: '📚', desc: 'Schools, funding, and student debt', inflBonus: 0.8, repBonus: 1.2, appBonus: 1.0 },
  { id: 'infrastructure', name: 'Infrastructure', emoji: '🏗️', desc: 'Roads, bridges, and broadband', inflBonus: 1.2, repBonus: 0.8, appBonus: 1.0 },
  { id: 'security', name: 'National Security', emoji: '🛡️', desc: 'Defense, cyber, and homeland', inflBonus: 1.0, repBonus: 0.8, appBonus: 1.0 },
  { id: 'immigration', name: 'Immigration', emoji: '🌍', desc: 'Border policy and reform', inflBonus: 0.8, repBonus: 0.8, appBonus: 1.2 },
  { id: 'unity', name: 'Unity & Bipartisanship', emoji: '🤝', desc: 'Cross-party cooperation', inflBonus: 0.7, repBonus: 1.3, appBonus: 1.0 },
  { id: 'reform', name: 'Government Reform', emoji: '⚖️', desc: 'Ethics, transparency, and voting rights', inflBonus: 0.8, repBonus: 1.2, appBonus: 1.0 },
  { id: 'jobs', name: 'Jobs & Labor', emoji: '👷', desc: 'Wages, unions, and workforce', inflBonus: 1.0, repBonus: 0.7, appBonus: 1.3 },
  { id: 'future', name: 'The Future', emoji: '🔮', desc: 'Innovation, climate, and long-term vision', inflBonus: 1.0, repBonus: 1.0, appBonus: 1.0 },
  { id: 'taxes', name: 'Tax Policy', emoji: '🧾', desc: 'Tax reform and fiscal responsibility', inflBonus: 1.0, repBonus: 0.8, appBonus: 1.0 },
  { id: 'climate', name: 'Climate & Energy', emoji: '🌿', desc: 'Environment and clean energy', inflBonus: 0.8, repBonus: 1.0, appBonus: 1.2 }
];

// ============================================================
// GLOBAL STYLE AMENDMENTS (procedural modifiers)
// ============================================================
const AMENDMENTS = [
  {
    id: 'partnership',
    name: 'Strategic Partnership Program',
    desc: 'Adds bipartisan oversight panels to ensure implementation accountability',
    difficultyMod: 0.1,
    supportMod: { center: 0.08, right: 0.1, left: -0.05 },
    icon: '🤝'
  },
  {
    id: 'funding',
    name: 'Broad Funding Package',
    desc: 'Includes targeted spending for multiple states to build wider coalition',
    difficultyMod: 0.15,
    supportMod: { center: 0.1, left: 0.05, right: 0.03 },
    icon: '💰'
  },
  {
    id: 'sunset',
    name: 'Sunset Clause',
    desc: 'Mandatory review after 5 years allows future flexibility',
    difficultyMod: -0.05,
    supportMod: { right: 0.1, center: 0.05, left: -0.05 },
    icon: '⏳'
  },
  {
    id: 'fastrack',
    name: 'Fast-Track Implementation',
    desc: 'Removes bureaucratic delays for immediate action',
    difficultyMod: 0.1,
    supportMod: { left: 0.1, center: -0.03, right: -0.05 },
    icon: '🚀'
  },
  {
    id: 'compromise',
    name: 'Compromise Language',
    desc: 'Moderates extreme provisions to attract moderate support',
    difficultyMod: -0.1,
    supportMod: { center: 0.12, right: 0.05, left: 0.05 },
    icon: '⚖️'
  }
];

// ============================================================
// UTILITY FUNCTIONS
// ============================================================
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getPartyColor(party) {
  switch(party) {
    case 'Democrat': return '#2980b9';
    case 'Republican': return '#c0392b';
    case 'Independent': return '#f39c12';
    default: return '#888';
  }
}

function getMemberIdeologyLabel(score) {
  if (score < 25) return "Liberal";
  if (score < 40) return "Moderate-Liberal";
  if (score < 60) return "Moderate";
  if (score < 75) return "Moderate-Conservative";
  return "Conservative";
}

// ============================================================
// SETUP
// ============================================================
let selectedParty = null;

function selectParty(el) {
  document.querySelectorAll('.party-btn').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
  selectedParty = el.dataset.party;
}

function startGame() {
  const nameInput = document.getElementById('player-name').value.trim();
  const stateSelect = document.getElementById('player-state');
  const state = stateSelect.value || pick(['Alabama','California','Texas','New York','Florida','Pennsylvania','Ohio','Illinois','Virginia','Arizona']);

  if (!selectedParty) {
    alert('Please select a political party!');
    return;
  }

  GameState.player = {
    name: nameInput || "Representative Smith",
    party: selectedParty,
    state: state,
    ideology: selectedParty === 'Democrat' ? rand(15, 35) :
              selectedParty === 'Republican' ? rand(65, 85) :
              rand(35, 65),
    influence: 10,
    reputation: 10,
    approval: 50,
    rank: 0,
    politicalCapital: 0,
    billsPassed: 0,
    billsFailed: 0,
    membersLobbied: 0,
    speechesGiven: 0
  };

  GameState.promises = [];
  GameState.pressureRelations = {};

  generateCongress();
  initCommittees();
  GameState.turn = 1;
  GameState.actionsLeft = GameState.maxActions;

  document.getElementById('setup-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.add('active');

  updateUI();
  addLog('event', 'Welcome to the House',
    `${GameState.player.name} takes their seat representing ${GameState.player.state}. ` +
    `As a ${GameState.player.party}, the journey through Congress begins.`);
  addLog('headline', HEADLINES[pick(HEADLINES.length)].replace('📰 ', ''),
    'A new congressional session begins. The nation watches.');

  const speakerMem = GameState.congress.find(m => m.name === GameState.speaker);
  if (speakerMem) {
    const speakerPartyTag = speakerMem.party.toLowerCase();
    addLog('event', '🗳️ Speaker of the House',
      `<strong>${GameState.speaker}</strong> <span class="member-party-tag ${speakerPartyTag}">${speakerMem.party}</span> presides as Speaker. ` +
      `The next election will be at Turn ${GameState.speakerElectionTurn}.`);
  }
}

// ============================================================
// CONGRESS GENERATION
// ============================================================
function generateCongress() {
  const firstNames = ['James','Mary','John','Patricia','Robert','Jennifer','Michael','Linda','David','Elizabeth',
    'William','Barbara','Richard','Susan','Joseph','Jessica','Sarah','Daniel','Karen','Christopher',
    'Charles','Lisa','Brian','Nancy','Kevin','Betty','Steven','Margaret','Paul','Sandra','Steven','Donna',
    'Andrew','Carol','Joshua','Ruth','Kenneth','Sharon','Steven','Michelle','Kevin','Laura','Brian','Kimberly',
    'George','Deborah','Timothy','Emily','Ronald','Amy','Eric','Anna','Stephen','Katherine','Larry','Christine',
    'Justin','Sarah','Scott','Leah','Benjamin','Hannah','Nathan','Grace'];
  const lastNames = ['Smith','Johnson','Williams','Brown','Jones','Garcia','Miller','Davis','Rodriguez','Martinez',
    'Hernandez','Lopez','Gonzalez','Wilson','Anderson','Thomas','Taylor','Moore','Jackson','Martin',
    'Lee','Perez','Thompson','White','Harris','Sanchez','Clark','Ramirez','Lewis','Robinson',
    'Walker','Young','Allen','King','Wright','Scott','Torres','Nguyen','Hill','Flores',
    'Cruz','Griffin','Morris','Reed','Cook','Morgan','Bell','Murphy','Bailey','Rivera'];

  const partyDistribution = {
    Democrat: Math.floor(45 * 0.40),
    Republican: Math.floor(45 * 0.40),
    Independent: 45 - Math.floor(45 * 0.40) - Math.floor(45 * 0.40)
  };

  const members = [];
  let usedNames = new Set();

  function createMember(party) {
    let name;
    do {
      name = pick(firstNames) + ' ' + pick(lastNames);
    } while (usedNames.has(name));
    usedNames.add(name);

    const personality = pick(PERSONALITIES);
    const ideology = party === 'Democrat' ? rand(10, 40) :
                     party === 'Republican' ? rand(60, 95) :
                     rand(30, 70);
    const influence = rand(5, 80);

    return {
      name: name,
      party: party,
      ideology: ideology,
      personality: personality,
      influence: influence,
      loyalty: party === GameState.player.party ? rand(60, 100) : rand(10, 50),
      favorWithPlayer: 0,
      lobbied: false,
      lobbyResult: null,
      lobbiedBillId: null
    };
  }

  for (let i = 0; i < partyDistribution.Democrat; i++) members.push(createMember('Democrat'));
  for (let i = 0; i < partyDistribution.Republican; i++) members.push(createMember('Republican'));
  for (let i = 0; i < partyDistribution.Independent; i++) members.push(createMember('Independent'));

  for (let i = members.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [members[i], members[j]] = [members[j], members[i]];
  }

  GameState.congress = members;
}

// ============================================================
// BILL SYSTEM
// ============================================================

let pendingBillSelection = null;
let pendingBillProvisions = null;

function openIntroduceBillModal() {
  if (GameState.bills.filter(b => b.status !== 'passed' && b.status !== 'failed').length >= 2) {
    showModal('<h2>⚠️ Limit Reached</h2><p>You can only have 2 active bills at a time.</p><button class="modal-close" onclick="closeModal()">OK</button>');
    return;
  }

  const categories = Object.keys(BILL_TEMPLATES);
  let html = '<h2>📜 Introduce New Bill</h2>';

  categories.forEach(cat => {
    html += `<h4 style="color:${getPartyColor('')}; margin:12px 0 8px 0; text-transform:capitalize;">${cat}</h4>`;
    BILL_TEMPLATES[cat].forEach((bill, idx) => {
      const isLeft = bill.left > 0;
      const isRight = bill.left < 0;
      const label = isLeft ? '🔵 Left' : isRight ? '🔴 Right' : '⚪ Center';
      html += `<div class="modal-option" onclick="selectBillAndShowAmendments('${cat}', ${idx})">
        <div class="opt-name">${bill.name}</div>
        <div class="opt-detail">Policy: ${label} | Difficulty: ${'⭐'.repeat(Math.ceil(bill.difficulty * 5))} | Leaning: ${bill.left > 0.3 ? 'Progressive' : bill.left < -0.3 ? 'Conservative' : 'Moderate'}</div>
      </div>`;
    });
  });

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

function selectBillAndShowAmendments(category, idx) {
  const template = BILL_TEMPLATES[category][idx];
  pendingBillSelection = { category, idx, template };

  // Show amendment selection modal
  let html = '<h2>📝 Step 1 — Select Style Amendments</h2>';
  html += `<p style="color:#3498db; margin-bottom:16px; font-size:0.9em;">📜 <strong>${template.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Amendments affect bill difficulty and broad ideology support. Select up to 3.</p>';

  AMENDMENTS.forEach((amend, i) => {
    const supportDesc = [];
    if (amend.supportMod.center > 0) supportDesc.push(`+${amend.supportMod.center*100}% center`);
    if (amend.supportMod.center < 0) supportDesc.push(`${amend.supportMod.center*100}% center`);
    if (amend.supportMod.right > 0) supportDesc.push(`+${amend.supportMod.right*100}% right`);
    if (amend.supportMod.right < 0) supportDesc.push(`${amend.supportMod.right*100}% right`);
    if (amend.supportMod.left > 0) supportDesc.push(`+${amend.supportMod.left*100}% left`);
    if (amend.supportMod.left < 0) supportDesc.push(`${amend.supportMod.left*100}% left`);
    const diffText = amend.difficultyMod > 0 ? `+${amend.difficultyMod}` : amend.difficultyMod;
    const diffColor = amend.difficultyMod > 0 ? '#e74c3c' : amend.difficultyMod < 0 ? '#2ecc71' : '#888';

    html += `<div class="amendment-option" onclick="toggleAmendment(this, ${i})" data-idx="${i}">
      <input type="checkbox" style="display:none;">
      <div class="amendment-header">
        <span class="amendment-icon">${amend.icon}</span>
        <span class="amendment-name">${amend.name}</span>
        <span class="amendment-diff" style="color:${diffColor}">Difficulty: ${diffText}</span>
      </div>
      <div class="amendment-desc">${amend.desc}</div>
      <div class="amendment-effects">${supportDesc.join(' | ')}</div>
    </div>`;
  });

  html += '<div class="amendment-actions"><span id="amendment-count">0</span> / 3 selected</div>';
  html += '<div class="modal-actions"><button class="modal-btn secondary" onclick="openIntroduceBillModal()">← Back</button><button class="modal-btn primary" id="amend-next-btn" onclick="showProvisionSelection()">Next: Select Provisions →</button></div>';
  html += '<button class="modal-close" onclick="closeModal(); pendingBillSelection=null;">Cancel</button>';
  showModal(html);
}

function toggleAmendment(el, amendIdx) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  const countEl = document.getElementById('amendment-count');
  const nextBtn = document.getElementById('amend-next-btn');

  checkbox.checked = !checkbox.checked;

  if (checkbox.checked) {
    el.classList.add('selected');
  } else {
    el.classList.remove('selected');
  }

  const input = el.querySelector('input');
  input.style.display = 'block';
  setTimeout(() => { input.style.display = 'none'; }, 50);

  const selectedCount = document.querySelectorAll('.amendment-option.selected').length;
  countEl.textContent = selectedCount;
}

function showProvisionSelection() {
  if (!pendingBillSelection) return;

  const template = pendingBillSelection.template;
  const provisions = template.provisions || [];

  let html = '<h2>📋 Step 2 — Select Bill Provisions</h2>';
  html += `<p style="color:#3498db; margin-bottom:4px; font-size:0.9em;">📜 <strong>${template.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">These are the specific policy items in the bill. Toggle on the ones you want and set funding amounts where applicable. You can modify these later.</p>';

  provisions.forEach((prov, i) => {
    const isFunding = prov.type === 'funding';
    const defaultChecked = i < 3 ? 'checked' : '';
    const selectedClass = i < 3 ? ' selected' : '';
    const fundingColor = prov.leftEffect + prov.rightEffect > 0.1 ? '#2ecc71' : prov.leftEffect + prov.rightEffect < -0.05 ? '#e74c3c' : '#888';

    html += `<div class="provision-option${selectedClass}" onclick="toggleProvision(this, ${i})" data-idx="${i}">
      <input type="checkbox" style="display:none;" ${defaultChecked}>
      <div class="provision-header">
        <span class="provision-icon">${isFunding ? '💰' : '📋'}</span>
        <span class="provision-name">${prov.name}</span>
        <span class="provision-type-tag" style="background:${isFunding ? '#2ecc71' : '#3498db'}; color:#fff; font-size:0.7em; padding:2px 6px; border-radius:4px;">${isFunding ? 'FUNDING' : 'POLICY'}</span>
      </div>
      <div class="provision-desc">${prov.desc}</div>
      <div class="provision-effects" style="color:${fundingColor};">
        Left: ${prov.leftEffect > 0 ? '+' : ''}${prov.leftEffect} | Right: ${prov.rightEffect > 0 ? '+' : ''}${prov.rightEffect} | Difficulty: ${prov.difficultyMod > 0 ? '+' : ''}${prov.difficultyMod}
      </div>
      ${isFunding ? `
      <div class="provision-funding">
        <label style="color:#888; font-size:0.8em;">Funding Amount ($${prov.minAmount}M – $${prov.maxAmount}M):</label>
        <input type="range" class="funding-slider" min="${prov.minAmount}" max="${prov.maxAmount}" value="${prov.defaultAmount}" step="50" oninput="updateFundingDisplay(this, ${i})" onclick="event.stopPropagation();">
        <span class="funding-value" style="color:#f39c12; font-weight:bold;">$${prov.defaultAmount}M</span>
      </div>` : ''}
    </div>`;
  });

  html += '<div class="modal-actions" style="margin-top:12px;">';
  html += '<button class="modal-btn secondary" onclick="selectBillAndShowAmendments(pendingBillSelection.category, pendingBillSelection.idx)">← Back to Amendments</button>';
  html += '<button class="modal-btn primary" id="confirm-bill-provisions-btn" onclick="confirmIntroduceBillWithProvisions()">Introduce Bill →</button>';
  html += '</div>';
  html += '<button class="modal-close" onclick="closeModal(); pendingBillSelection=null;">Cancel</button>';

  showModal(html);
}

function toggleProvision(el, provIdx) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  checkbox.checked = !checkbox.checked;

  if (checkbox.checked) {
    el.classList.add('selected');
  } else {
    el.classList.remove('selected');
  }
}

function updateFundingDisplay(input, idx) {
  const parent = input.closest('.provision-option');
  if (parent) {
    const display = parent.querySelector('.funding-value');
    if (display) {
      display.textContent = '$' + input.value + 'M';
    }
  }
}

function getSelectedProvisionData() {
  const provEls = document.querySelectorAll('.provision-option.selected');
  return Array.from(provEls).map(el => {
    const idx = parseInt(el.dataset.idx);
    const prov = { ...pendingBillSelection.template.provisions[idx] };
    if (prov.type === 'funding') {
      const slider = el.querySelector('.funding-slider');
      prov.amount = slider ? parseInt(slider.value) : prov.defaultAmount;
    }
    return prov;
  });
}

function confirmIntroduceBillWithProvisions() {
  if (!pendingBillSelection) return;

  const selectedEls = document.querySelectorAll('.amendment-option.selected');
  const selectedAmendIds = Array.from(selectedEls).map(el => parseInt(el.dataset.idx));
  const selectedAmendments = selectedAmendIds.map(idx => AMENDMENTS[idx]);

  const selectedProvisions = getSelectedProvisionData();

  const template = pendingBillSelection.template;

  const bill = {
    id: Date.now(),
    name: template.name,
    category: pendingBillSelection.category,
    left: template.left,
    difficulty: template.difficulty,
    baseDifficulty: template.difficulty,
    support: 0,
    status: 'introduced',
    votesFor: 0,
    votesAgainst: 0,
    abstains: 0,
    introTurn: GameState.turn,
    amendments: selectedAmendments,
    amendmentIds: selectedAmendIds,
    provisions: selectedProvisions,
    provisionIds: selectedProvisions.map(p => p.id)
  };

  recalcBillDifficulty(bill);
  recalcBillProvisionDifficulty(bill);

  GameState.bills.push(bill);
  GameState.actionsLeft--;

  const amendNames = selectedAmendments.map(a => `${a.icon} ${a.name}`).join(', ') || 'None';
  const provNames = selectedProvisions.map(p => `${p.type === 'funding' ? '💰' : '📋'} ${p.name}${p.amount ? ' ($' + p.amount + 'M)' : ''}`).join('<br>') || 'None';
  const diffColor = (bill.difficulty - bill.baseDifficulty) > 0 ? '#e74c3c' : '#2ecc71';

  addLog('action', '📜 Bill Introduced',
    `${bill.name}<br>` +
    `<span style="color:#888;">Category: ${pendingBillSelection.category}</span><br>` +
    `<span style="color:${diffColor};">Final Difficulty: ${bill.difficulty.toFixed(2)}</span><br>` +
    `<span style="color:#f39c12;">Amendments: ${amendNames}</span><br>` +
    `<span style="color:#3498db;">Provisions:<br>${provNames}</span>`);
  addLog('event', 'Committee Assignment', `${bill.name} has been assigned to the relevant committee for review.`);

  pendingBillSelection = null;
  updateUI();
  closeModal();
}

function recalcBillDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.amendments) {
    bill.amendments.forEach(a => { totalDiffMod += a.difficultyMod; });
  }
  bill.difficulty = clamp(bill.baseDifficulty + totalDiffMod, 0.1, 1.0);
}

function recalcBillProvisionDifficulty(bill) {
  let totalDiffMod = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { totalDiffMod += p.difficultyMod; });
  }
  bill.difficulty = clamp(bill.difficulty + totalDiffMod, 0.1, 1.0);
}

function getProvisionLeftEffects(bill) {
  let total = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { total += p.leftEffect || 0; });
  }
  return total;
}

function getProvisionRightEffects(bill) {
  let total = 0;
  if (bill.provisions) {
    bill.provisions.forEach(p => { total += p.rightEffect || 0; });
  }
  return total;
}

function callForVote() {
  const activeBills = GameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  if (activeBills.length === 0) {
    addLog('failure', 'No Bills to Vote On', 'Lobby members first, then call for a vote.');
    return;
  }

  let html = '<h2>🗳️ Call for Vote</h2><p>Select a bill to put to a vote:</p>';
  activeBills.forEach(bill => {
    const supportPct = Math.round(calculateSupport(bill));
    html += `<div class="modal-option" onclick="showChamberVoteAnimation(${bill.id})">
      <div class="opt-name">${bill.name}</div>
      <div class="opt-detail">Estimated support: ${supportPct}% | Status: ${bill.status}</div>
    </div>`;
  });
  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

function getAmendmentBonuses(bill) {
  let amendmentBonuses = {};
  if (bill.amendments) {
    bill.amendments.forEach(amend => {
      amendmentBonuses.left = (amendmentBonuses.left || 0) + (amend.supportMod.left || 0);
      amendmentBonuses.center = (amendmentBonuses.center || 0) + (amend.supportMod.center || 0);
      amendmentBonuses.right = (amendmentBonuses.right || 0) + (amend.supportMod.right || 0);
    });
  }
  // Add provision effects to ideological bonuses
  if (bill.provisions) {
    bill.provisions.forEach(prov => {
      amendmentBonuses.left = (amendmentBonuses.left || 0) + (prov.leftEffect || 0);
      amendmentBonuses.right = (amendmentBonuses.right || 0) + (prov.rightEffect || 0);
    });
  }
  return amendmentBonuses;
}

function calculateSupport(bill) {
  let supportCount = 0;
  let total = GameState.congress.length;

  const amendmentBonuses = getAmendmentBonuses(bill);

  GameState.congress.forEach(member => {
    let chance = 0.5;

    if (member.party === GameState.player.party) {
      chance += 0.3;
    } else {
      chance -= 0.2;
    }

    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) + ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    if (member.personality.type === 'Loyal Party Member' && member.party === GameState.player.party) {
      chance += 0.2;
    }
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) {
      chance += 0.25;
    }
    if (member.personality.type === 'Principled') {
      chance += (1 - bill.difficulty) * 0.1;
    }
    if (member.personality.type === 'Swing Voter') {
      chance += (member.favorWithPlayer / 100) * 0.2;
    }

    if (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) {
      chance -= 0.1;
    }

    if (member.lobbyResult && member.lobbyResult.success && member.lobbyResult.billId === bill.id) {
      chance += 0.25;
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'conditional' && member.lobbyResult.billId === bill.id) {
      const reqProvId = member.lobbyResult.requestedProvisionId;
      const hasProv = bill.provisionIds && bill.provisionIds.includes(reqProvId);
      if (hasProv) {
        chance += 0.30;
      } else {
        chance -= 0.05;
      }
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'no' && member.lobbyResult.billId === bill.id) {
      chance -= 0.15;
    }

    chance += (GameState.player.influence / 200) * 0.15;
    chance += (GameState.player.reputation / 200) * 0.1;

    if (member.lobbied && member.lobbiedBillId === bill.id) {
      chance += 0.15;
    }

    chance -= bill.difficulty * 0.15;

    chance = clamp(chance, 0.05, 0.95);
    if (Math.random() < chance) supportCount++;
  });

  return supportCount;
}

function executeVote(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const amendmentBonuses = getAmendmentBonuses(bill);

  let votesFor = 0;
  let votesAgainst = 0;
  let abstains = 0;
  const total = GameState.congress.length;

  GameState.congress.forEach(member => {
    let chance = 0.5;

    if (member.party === GameState.player.party) chance += 0.35;
    else chance -= 0.25;

    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) + ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    if (member.personality.type === 'Loyal Party Member' && member.party === GameState.player.party) chance += 0.25;
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) chance += 0.25;
    if (member.personality.type === 'Principled') chance += 0.05;
    if (member.personality.type === 'Swing Voter') chance += (member.favorWithPlayer / 100) * 0.25;
    if (member.personality.type === 'Ambitious') chance += (GameState.player.influence / 300);

    chance += (GameState.player.influence / 200) * 0.15;
    chance += (GameState.player.reputation / 250) * 0.1;

    const popSupportVoteBonus = (GameState.player.populationSupport || 0) / 400;
    chance += popSupportVoteBonus;

    if (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) {
      chance -= 0.1;
    }

    if (member.lobbyResult && member.lobbyResult.success && member.lobbyResult.billId === bill.id) {
      chance += 0.30;
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'conditional' && member.lobbyResult.billId === bill.id) {
      const reqProvId = member.lobbyResult.requestedProvisionId;
      const hasProv = bill.provisionIds && bill.provisionIds.includes(reqProvId);
      if (hasProv) {
        chance += 0.35;
        member.lobbyResult = null;
      } else {
        chance -= 0.10;
      }
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'no' && member.lobbyResult.billId === bill.id) {
      chance -= 0.20;
    }

    if (member.lobbied && member.lobbiedBillId === bill.id) chance += 0.15;
    chance -= bill.difficulty * 0.15;

    chance = clamp(chance, 0.05, 0.95);

    const roll = Math.random();
    if (roll < chance) {
      votesFor++;
    } else if (roll < chance + 0.15) {
      abstains++;
    } else {
      votesAgainst++;
    }
  });

  bill.votesFor = votesFor;
  bill.votesAgainst = votesAgainst;
  bill.abstains = abstains;

  const majority = Math.floor(total / 2) + 1;
  const passed = votesFor >= majority;

  bill.status = passed ? 'passed' : 'failed';

  GameState.congress.forEach(member => {
    if (member.lobbyResult && member.lobbyResult.billId === bill.id) {
      member.lobbyResult = null;
    }
  });

  GameState.promises.forEach(promise => {
    if (!promise.fulfilled && promise.billName === bill.name) {
      promise.fulfilled = true;
      const member = GameState.congress.find(m => m.name === promise.memberName);
      if (member) {
        member.favorWithPlayer += rand(10, 20);
        member.loyalty = clamp(member.loyalty + rand(5, 15), 0, 100);
      }
    }
  });

  if (passed) {
    GameState.player.billsPassed++;
    const influenceGain = rand(10, 25);
    const reputationGain = rand(8, 15);
    GameState.player.influence += influenceGain;
    GameState.player.reputation += reputationGain;
    GameState.player.approval = clamp(GameState.player.approval + rand(3, 8), 0, 100);

    addLog('success', `🎉 ${bill.name} PASSES!`,
      `<span style="color:#2ecc71">FOR: ${votesFor}</span> | <span style="color:#e74c3c">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}<br>` +
      `Influence +${influenceGain} | Reputation +${reputationGain}`);
    addLog('headline', HEADLINES[pick(HEADLINES.length)],
      `${bill.name} successfully passes the House of Representatives!`);
  } else {
    GameState.player.billsFailed++;
    const influenceLoss = rand(2, 8);
    GameState.player.influence = Math.max(0, GameState.player.influence - influenceLoss);
    GameState.player.approval = clamp(GameState.player.approval - rand(2, 5), 0, 100);

    addLog('failure', `❌ ${bill.name} FAILS!`,
      `<span style="color:#e74c3c">FOR: ${votesFor}</span> | <span style="color:#2ecc71">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}<br>` +
      `Influence -${influenceLoss}`);
  }

  GameState.actionsLeft = 0;
  updateUI();
  closeModal();
  checkRank();
}

// ============================================================
// FLOOR VOTE BILL (every 3 turns)
// ============================================================

let pendingFloorVoteBill = null;

function triggerFloorVoteBill() {
  if (GameState.won) return;

  const categories = Object.keys(BILL_TEMPLATES);
  const category = pick(categories);
  const bill = pick(BILL_TEMPLATES[category]);

  const leaningLabel = bill.left > 0.3 ? 'Progressive' : bill.left < -0.3 ? 'Conservative' : 'Moderate';
  const leaningColor = bill.left > 0.3 ? '#2ecc71' : bill.left < -0.3 ? '#e74c3c' : '#f39c12';

  const displayProvs = bill.provisions ? bill.provisions.slice(0, 3) : [];

  let html = `<h2>📜 Floor Vote: ${bill.name}</h2>`;
  html += `<div style="background:#0f3460; border-radius:8px; padding:16px; margin:12px 0;">
    <p style="color:#f39c12; margin-bottom:4px;">Category: ${category}</p>
    <p style="color:#888; font-size:0.85em; margin-bottom:12px;">A bill has reached the floor! Your vote will affect how other members and the public view you.</p>
    <h4 style="color:#3498db; margin-bottom:6px;">Key Provisions:</h4>`;
  displayProvs.forEach(p => {
    html += `<div style="padding:2px 0; font-size:0.82em; color:#ccc;">• ${p.name}</div>`;
  });
  html += `<p style="margin-top:12px; font-size:0.9em;">Leaning: <span style="color:${leaningColor}; font-weight:600;">${leaningLabel}</span></p>`;
  html += `</div>`;

  html += `<div style="display:flex; gap:12px; margin-top:16px;">
    <button class="modal-btn primary" onclick="castFloorVote(${bill.left}, 'yes')" style="flex:1; background:#2ecc71;">✅ Vote Yea</button>
    <button class="modal-btn primary" onclick="castFloorVote(${bill.left}, 'no')" style="flex:1; background:#e74c3c;">❌ Vote Nay</button>
  </div>`;

  pendingFloorVoteBill = bill.name;
  showModal(html);
}

function castFloorVote(billLeaning, vote) {
  closeModal();

  const billName = pendingFloorVoteBill || 'Unknown Bill';
  pendingFloorVoteBill = null;

  const playerIdeology = GameState.player.ideology;

  const isLeftBill = billLeaning > 0.2;
  const isRightBill = billLeaning < -0.2;
  const playerIsLeft = playerIdeology < 40;
  const playerIsRight = playerIdeology > 60;

  let votedWithIdeology = false;
  if (vote === 'yes') {
    votedWithIdeology = (isLeftBill && playerIsLeft) || (isRightBill && playerIsRight) || (!isLeftBill && !isRightBill && !playerIsLeft && !playerIsRight);
  } else {
    votedWithIdeology = (isLeftBill && playerIsRight) || (isRightBill && playerIsLeft);
  }

  let repChange = 0, approvalChange = 0, popChange = 0, inflChange = 0;

  repChange += votedWithIdeology ? rand(2, 5) : -rand(0, 2);
  approvalChange += votedWithIdeology ? rand(1, 3) : -rand(1, 2);

  GameState.congress.forEach(m => {
    const mIsLeft = m.ideology < 40;
    const mIsRight = m.ideology > 60;

    if (vote === 'yes') {
      if ((isLeftBill && mIsLeft) || (isRightBill && mIsRight) || (!isLeftBill && !isRightBill && !mIsLeft && !mIsRight)) {
        m.favorWithPlayer += rand(3, 8);
      } else {
        m.favorWithPlayer = Math.max(0, m.favorWithPlayer - rand(2, 5));
      }
    } else {
      if ((isLeftBill && mIsRight) || (isRightBill && mIsLeft)) {
        m.favorWithPlayer += rand(3, 8);
      } else {
        m.favorWithPlayer = Math.max(0, m.favorWithPlayer - rand(1, 4));
      }
    }
  });

  popChange = vote === 'yes' ? rand(3, 8) : -rand(2, 5);
  inflChange = vote === 'yes' ? rand(1, 3) : rand(0, 2);

  GameState.player.reputation = Math.max(0, GameState.player.reputation + repChange);
  GameState.player.approval = clamp(GameState.player.approval + approvalChange, 0, 100);
  GameState.player.populationSupport = clamp((GameState.player.populationSupport || 0) + popChange, 0, 150);
  GameState.player.influence = Math.max(0, GameState.player.influence + inflChange);

  if (!GameState.floorVotes) GameState.floorVotes = [];
  GameState.floorVotes.push({ billName, vote, turn: GameState.turn, leaning: billLeaning });

  const voteLabel = vote === 'yes' ? 'FOR' : 'AGAINST';
  addLog('action', `🗳️ Floor Vote: ${voteLabel}`,
    `You voted ${voteLabel} on <strong>${billName}</strong>.<br>` +
    `<span style="color:#888;">Rep ${repChange >= 0 ? '+' : ''}${repChange} | ` +
    `Approv ${approvalChange >= 0 ? '+' : ''}${approvalChange}% | ` +
    `Support ${popChange >= 0 ? '+' : ''}${popChange}</span>`);

  updateUI();
}

// ============================================================
// MODIFY AMENDMENTS & PROVISIONS (from bill card)
// ============================================================
function openModifyAmendmentsModal(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;
  if (bill.status !== 'introduced' && bill.status !== 'lobbying') {
    showModal('<h2>⚠️ Cannot Modify</h2><p>This bill is no longer in an editable state.</p><button class="modal-close" onclick="closeModal()">OK</button>');
    return;
  }

  let html = '<h2>🔧 Modify Bill Components</h2>';
  html += `<p style="color:#3498db; margin-bottom:12px; font-size:0.9em;">📜 <strong>${bill.name}</strong></p>`;
  html += `<div style="display:flex; gap:8px; margin-bottom:16px;">
    <button class="modal-btn primary" onclick="openModifyAmendmentsOnly(${billId})" style="flex:1;">🔧 Style Amendments</button>
    <button class="modal-btn primary" onclick="openModifyProvisionsOnly(${billId})" style="flex:1;">📋 Policy Provisions</button>
  </div>`;
  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

function openModifyAmendmentsOnly(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  let html = '<h2>🔧 Style Amendments</h2>';
  html += `<p style="color:#3498db; margin-bottom:16px; font-size:0.9em;">📜 <strong>${bill.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Toggle style amendments on/off. Select up to 3.</p>';

  AMENDMENTS.forEach((amend, i) => {
    const currentlySelected = bill.amendmentIds && bill.amendmentIds.includes(i);
    const supportDesc = [];
    if (amend.supportMod.center > 0) supportDesc.push(`+${amend.supportMod.center*100}% center`);
    if (amend.supportMod.center < 0) supportDesc.push(`${amend.supportMod.center*100}% center`);
    if (amend.supportMod.right > 0) supportDesc.push(`+${amend.supportMod.right*100}% right`);
    if (amend.supportMod.right < 0) supportDesc.push(`${amend.supportMod.right*100}% right`);
    if (amend.supportMod.left > 0) supportDesc.push(`+${amend.supportMod.left*100}% left`);
    if (amend.supportMod.left < 0) supportDesc.push(`${amend.supportMod.left*100}% left`);
    const diffText = amend.difficultyMod > 0 ? `+${amend.difficultyMod}` : amend.difficultyMod;
    const diffColor = amend.difficultyMod > 0 ? '#e74c3c' : amend.difficultyMod < 0 ? '#2ecc71' : '#888';

    html += `<div class="amendment-option${currentlySelected ? ' selected' : ''}" onclick="toggleAmendmentModify(this, ${i})" data-idx="${i}">
      <input type="checkbox" style="display:none;"${currentlySelected ? ' checked' : ''}>
      <div class="amendment-header">
        <span class="amendment-icon">${amend.icon}</span>
        <span class="amendment-name">${amend.name}</span>
        <span class="amendment-diff" style="color:${diffColor}">Difficulty: ${diffText}</span>
      </div>
      <div class="amendment-desc">${amend.desc}</div>
      <div class="amendment-effects">${supportDesc.join(' | ')}</div>
    </div>`;
  });

  html += `<div class="amendment-actions"><span id="modify-amend-count">${bill.amendmentIds ? bill.amendmentIds.length : 0}</span> / 3 selected</div>`;
  html += '<div class="modal-actions"><button class="modal-btn secondary" onclick="openModifyAmendmentsModal(' + billId + ')">← Back</button><button class="modal-btn primary" id="confirm-modify-btn" onclick="confirmModifyAmendments(' + billId + ')">Save Changes</button></div>';
  showModal(html);
}

function openModifyProvisionsOnly(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const template = getBillTemplateByName(bill.name);
  const allProvisions = template ? template.provisions : (bill.provisions || []);

  let html = '<h2>📋 Policy Provisions</h2>';
  html += `<p style="color:#3498db; margin-bottom:16px; font-size:0.9em;">📜 <strong>${bill.name}</strong></p>`;
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Toggle provisions on/off and adjust funding amounts. Changes take effect immediately.</p>';

  allProvisions.forEach((prov, i) => {
    const currentlySelected = bill.provisionIds && bill.provisionIds.includes(prov.id);

    html += `<div class="provision-option${currentlySelected ? ' selected' : ''}" onclick="toggleProvisionModify(this, '${prov.id}')" data-prov-id="${prov.id}">
      <input type="checkbox" style="display:none;"${currentlySelected ? ' checked' : ''}>
      <div class="provision-header">
        <span class="provision-icon">${prov.type === 'funding' ? '💰' : '📋'}</span>
        <span class="provision-name">${prov.name}</span>
        <span class="provision-type-tag" style="background:${prov.type === 'funding' ? '#2ecc71' : '#3498db'}; color:#fff; font-size:0.7em; padding:2px 6px; border-radius:4px;">${prov.type === 'funding' ? 'FUNDING' : 'POLICY'}</span>
      </div>
      <div class="provision-desc">${prov.desc}</div>
      <div class="provision-effects" style="color:#888;">
        Left: ${prov.leftEffect > 0 ? '+' : ''}${prov.leftEffect} | Right: ${prov.rightEffect > 0 ? '+' : ''}${prov.rightEffect} | Difficulty: ${prov.difficultyMod > 0 ? '+' : ''}${prov.difficultyMod}
      </div>
      ${prov.type === 'funding' ? `
      <div class="provision-funding">
        <label style="color:#888; font-size:0.8em;">Funding Amount ($${prov.minAmount}M – $${prov.maxAmount}M):</label>
        <input type="range" class="funding-slider" min="${prov.minAmount}" max="${prov.maxAmount}" value="${getProvisionAmount(bill, prov.id, prov.defaultAmount)}" step="50" oninput="updateFundingModifyDisplay(this, '${prov.id}')" onclick="event.stopPropagation();">
        <span class="funding-value-modify" style="color:#f39c12; font-weight:bold;">$${getProvisionAmount(bill, prov.id, prov.defaultAmount)}M</span>
      </div>` : ''}
    </div>`;
  });

  html += '<div class="modal-actions" style="margin-top:12px;">';
  html += '<button class="modal-btn secondary" onclick="openModifyAmendmentsModal(' + billId + ')">← Back</button>';
  html += '<button class="modal-btn primary" onclick="confirmModifyProvisions(' + billId + ')">Save Changes</button>';
  html += '</div>';
  showModal(html);
}

function getBillTemplateByName(name) {
  for (const cat of Object.keys(BILL_TEMPLATES)) {
    for (const bill of BILL_TEMPLATES[cat]) {
      if (bill.name === name) return bill;
    }
  }
  return null;
}

function getProvisionAmount(bill, provId, defaultAmount) {
  if (bill.provisions) {
    const prov = bill.provisions.find(p => p.id === provId);
    if (prov && prov.amount) return prov.amount;
  }
  return defaultAmount;
}

function toggleProvisionModify(el, provId) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  checkbox.checked = !checkbox.checked;
  if (checkbox.checked) {
    el.classList.add('selected');
  } else {
    el.classList.remove('selected');
  }
}

function updateFundingModifyDisplay(input, provId) {
  const parent = input.closest('.provision-option');
  if (parent) {
    const display = parent.querySelector('.funding-value-modify');
    if (display) {
      display.textContent = '$' + input.value + 'M';
    }
  }
}

function toggleAmendmentModify(el, amendIdx) {
  const checkbox = el.querySelector('input[type="checkbox"]');
  const countEl = document.getElementById('modify-amend-count');
  checkbox.checked = !checkbox.checked;
  if (checkbox.checked) {
    el.classList.add('selected');
  } else {
    el.classList.remove('selected');
  }
  const selectedCount = document.querySelectorAll('.amendment-option.selected').length;
  if (countEl) countEl.textContent = selectedCount;
}

function confirmModifyAmendments(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const selectedEls = document.querySelectorAll('.amendment-option.selected');
  const selectedAmendIds = Array.from(selectedEls).map(el => parseInt(el.dataset.idx));
  const selectedAmendments = selectedAmendIds.map(idx => AMENDMENTS[idx]);

  bill.amendments = selectedAmendments;
  bill.amendmentIds = selectedAmendIds;
  recalcBillDifficulty(bill);
  recalcBillProvisionDifficulty(bill);

  const amendNames = selectedAmendments.map(a => `${a.icon} ${a.name}`).join(', ') || 'None removed';

  let fulfilledCount = 0;
  GameState.congress.forEach(member => {
    if (member.lobbyResult && member.lobbyResult.responseType === 'conditional' && member.lobbyResult.billId === bill.id) {
      if (selectedAmendIds.includes(member.lobbyResult.requestedAmendmentId)) {
        member.lobbyResult.success = true;
        member.lobbyResult.responseType = 'yes';
        member.favorWithPlayer += rand(5, 10);
        fulfilledCount++;
      }
    }
  });

  addLog('action', '🔧 Amendments Modified',
    `${bill.name}<br><span style="color:#f39c12;">Amendments: ${amendNames}</span>` +
    (fulfilledCount > 0 ? `<br><span style="color:#2ecc71;">${fulfilledCount} member(s) now satisfied with the bill!</span>` : ''));

  updateUI();
  closeModal();
}

function confirmModifyProvisions(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const selectedProvEls = document.querySelectorAll('.provision-option.selected');
  const selectedProvisions = Array.from(selectedProvEls).map(el => {
    const provId = el.dataset.provId;
    const template = getBillTemplateByName(bill.name);
    const provTemplate = template ? template.provisions.find(p => p.id === provId) : null;
    if (!provTemplate) return null;
    const prov = { ...provTemplate };
    if (prov.type === 'funding') {
      const slider = el.querySelector('.funding-slider');
      prov.amount = slider ? parseInt(slider.value) : prov.defaultAmount;
    }
    return prov;
  }).filter(p => p !== null);

  bill.provisions = selectedProvisions;
  bill.provisionIds = selectedProvisions.map(p => p.id);
  recalcBillDifficulty(bill);
  recalcBillProvisionDifficulty(bill);

  const provNames = selectedProvisions.map(p => `${p.type === 'funding' ? '💰' : '📋'} ${p.name}${p.amount ? ' ($' + p.amount + 'M)' : ''}`).join('<br>') || 'All removed';

  // Check if any conditional lobby promises were fulfilled by provision changes
  let fulfilledCount = 0;
  GameState.congress.forEach(member => {
    if (member.lobbyResult && member.lobbyResult.responseType === 'conditional' && member.lobbyResult.billId === bill.id) {
      if (member.lobbyResult.requestedProvisionId) {
        const hasProv = bill.provisionIds.includes(member.lobbyResult.requestedProvisionId);
        if (hasProv) {
          member.lobbyResult.success = true;
          member.lobbyResult.responseType = 'yes';
          member.favorWithPlayer += rand(5, 10);
          fulfilledCount++;
        }
      }
    }
  });

  addLog('action', '📋 Provisions Modified',
    `${bill.name}<br><span style="color:#3498db;">Provisions:<br>${provNames}</span>` +
    (fulfilledCount > 0 ? `<br><span style="color:#2ecc71;">${fulfilledCount} member(s) now satisfied with the bill!</span>` : ''));

  updateUI();
  closeModal();
}

// ============================================================
// LOBBY SYSTEM
// ============================================================
function openLobbyModal() {
  let html = '<h2>🤝 Lobby Members</h2>';
  html += '<div style="display:flex; gap:12px; margin:16px 0;">';
  html += `<div class="modal-option" style="flex:1; padding:16px;" onclick="openLobbyBillSelection()">
    <div class="opt-name">📜 Lobby for Vote</div>
    <div class="opt-detail">Win members' votes on bills</div>
  </div>`;
  html += `<div class="modal-option" style="flex:1; padding:16px;" onclick="openLobbyForCoalition()">
    <div class="opt-name">🤝 Lobby for Coalition</div>
    <div class="opt-detail">Add members to your alliance</div>
  </div>`;
  html += '</div>';
  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

function openLobbyBillSelection() {
  const activeBills = GameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  if (activeBills.length === 0) {
    addLog('failure', 'No Bills', 'You have no active bills to lobby for. Introduce a bill first.');
    openLobbyModal();
    return;
  }

  let html = '<h2>📜 Select Bill to Lobby For</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Choose an active bill to lobby members for support.</p>';

  activeBills.forEach(bill => {
    const supportPct = Math.round((calculateSupport(bill) / GameState.congress.length) * 100);
    html += `<div class="modal-option" onclick="openLobbyForBill(${bill.id})">
      <div class="opt-name">${bill.name}</div>
      <div class="opt-detail">Support: ~${supportPct}% | Status: ${bill.status === 'lobbying' ? 'Ready for vote' : 'In committee'}</div>
    </div>`;
  });

  html += '<button class="modal-close" onclick="closeModal()">Back</button>';
  showModal(html);
}

function openLobbyForBill(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const supportData = getBillMemberSupport(bill);

  let html = '<h2>🤝 Lobby Members</h2>';
  html += `<p style="color:#3498db; margin-bottom:4px;">📜 <strong>${bill.name}</strong></p>`;
  html += `<p style="color:#888; font-size:0.8em; margin-bottom:16px;">Approach members to win their vote. Each action costs 1 action point.</p>`;

  const undecideds = supportData.filter(d => d.stance === 'undecided');
  const opposers = supportData.filter(d => d.stance === 'oppose');
  const supporters = supportData.filter(d => d.stance === 'support');

  function renderMemberCard(d) {
    const m = d.member;
    const partyTag = m.party === 'Democrat' ? 'democrat' : m.party === 'Republican' ? 'republican' : 'independent';
    const sameParty = m.party === GameState.player.party;
    const ideologyLabel = getMemberIdeologyLabel(m.ideology);
    const alreadyLobbied = m.lobbied && m.lobbiedBillId === billId;
    const existingResult = m.lobbyResult && m.lobbyResult.billId === billId;
    const pressured = GameState.pressureRelations[m.name] && GameState.pressureRelations[m.name] > 0;

    let statusBadge = '';
    if (existingResult) {
      if (m.lobbyResult.responseType === 'yes' || m.lobbyResult.success) {
        statusBadge = '<span style="color:#2ecc71; font-size:0.8em;">✅ Agreed to vote YES</span>';
      } else if (m.lobbyResult.responseType === 'conditional') {
        if (m.lobbyResult.requestedProvisionId) {
          statusBadge = `<span style="color:#f39c12; font-size:0.75em;">⚠️ Wants provision change</span>`;
        } else {
          statusBadge = `<span style="color:#f39c12; font-size:0.75em;">⚠️ Wants: ${AMENDMENTS[m.lobbyResult.requestedAmendmentId]?.icon || ''} amendment</span>`;
        }
      } else if (m.lobbyResult.responseType === 'no') {
        statusBadge = '<span style="color:#e74c3c; font-size:0.8em;">❌ Refused to vote</span>';
      }
    } else if (alreadyLobbied) {
      statusBadge = '<span style="color:#3498db; font-size:0.75em;">🔔 Lobbied this turn</span>';
    }
    if (pressured) {
      statusBadge += `<br><span style="color:#e74c3c; font-size:0.7em;">⚡ Pressured (${GameState.pressureRelations[m.name]} turns)</span>`;
    }

    return `<div class="member-card" style="${alreadyLobbied ? 'opacity:0.7;' : ''}${existingResult && existingResult.responseType === 'yes' ? 'border-left:3px solid #2ecc71;' : ''}">
      <div class="member-header">
        <span class="member-name">${m.name}</span>
        <span class="member-party-tag ${partyTag}">${m.party}</span>
        <span style="color:#888; font-size:0.8em;">${Math.round(d.chance * 100)}%</span>
      </div>
      <div class="member-info">
        ${ideologyLabel} | ${m.personality.type}<br>
        Influence: ${m.influence} | Loyalty: ${m.loyalty}% | Favor: ${m.favorWithPlayer}%
        ${sameParty ? '<br><span style="color:#3498db;">Same party as you</span>' : '<br><span style="color:#e74c3c;">Opposing party</span>'}
        ${statusBadge ? '<br>' + statusBadge : ''}
      </div>
      ${!alreadyLobbied ? `
      <div class="lobby-actions">
        <button class="lobby-btn" onclick="lobbyMemberNew(${GameState.congress.indexOf(m)}, ${billId}, 'convince')">💬 Convince</button>
        <button class="lobby-btn" onclick="lobbyMemberNew(${GameState.congress.indexOf(m)}, ${billId}, 'promise')">🤝 Promise</button>
        <button class="lobby-btn" onclick="lobbyMemberNew(${GameState.congress.indexOf(m)}, ${billId}, 'pressure')">⚡ Pressure</button>
      </div>` : '<div style="color:#888; font-size:0.8em; padding:8px;">Already approached this turn</div>'}
    </div>`;
  }

  if (undecideds.length > 0) {
    html += '<h4 style="color:#f39c12; margin:16px 0 8px 0;">⚠️ Undecided — Best Lobbying Targets (' + undecideds.length + ')</h4>';
    undecideds.forEach(d => { html += renderMemberCard(d); });
  }

  if (opposers.length > 0) {
    html += '<h4 style="color:#e74c3c; margin:16px 0 8px 0;">❌ Opposing — Harder to Convince (' + opposers.length + ')</h4>';
    opposers.forEach(d => { html += renderMemberCard(d); });
  }

  if (supporters.length > 0) {
    html += '<h4 style="color:#2ecc71; margin:16px 0 8px 0;">✅ Already Supporting (' + supporters.length + ')</h4>';
    html += '<p style="color:#888; font-size:0.75em; margin-bottom:8px;">These members are likely to vote yes. Lobby them to lock in their vote.</p>';
    supporters.forEach(d => { html += renderMemberCard(d); });
  }

  html += `<div style="margin-top:12px;"><button class="modal-btn secondary" onclick="openLobbyModal()">← Back to Bills</button><button class="modal-close" style="float:right;" onclick="closeModal()">Close</button></div>`;
  showModal(html);
}

function openLobbyForCoalition() {
  if (GameState.congress.length === 0) {
    showModal('<h2>🤝 Lobby for Coalition</h2><p>No congress members available.</p><button class="modal-close" onclick="closeModal()">Close</button>');
    return;
  }

  let html = '<h2>🤝 Lobby for Coalition</h2>';
  html += '<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Approach members to add them to your alliance. Each action costs 1 action point.</p>';
  html += '<p style="color:#f39c12; font-size:0.8em; margin-bottom:12px;">💡 Allied members get +2% vote influence and support your agenda.</p>';

  const allies = GameState.alliances ? Object.values(GameState.alliances).filter(a => a.loyal).length : 0;
  const coalitionInfluence = allies * 2;
  
  html += `<div style="margin-bottom:16px; padding:12px; background:rgba(52,152,219,0.1); border-radius:8px; border:1px solid #1a4a8a;">
    <div style="font-weight:600;">🤝 Your Coalition: <span style="color:#3498db;">${allies}</span> allied members</div>
    <div style="margin-top:8px;">Combined vote influence: <strong>+${coalitionInfluence}%</strong></div>
  </div>`;

  const undecideds = GameState.congress.filter(m => {
    if (GameState.alliances && GameState.alliances[m.name]?.loyal) return false;
    return true;
  }).sort((a, b) => {
    const aMatch = a.party === GameState.player.party ? 1 : 0;
    const bMatch = b.party === GameState.player.party ? 1 : 0;
    if (aMatch !== bMatch) return bMatch - aMatch;
    const aIdeologyDiff = Math.abs(a.ideology - GameState.player.ideology);
    const bIdeologyDiff = Math.abs(b.ideology - GameState.player.ideology);
    return bIdeologyDiff - aIdeologyDiff;
  });

  const opposers = GameState.congress.filter(m => {
    if (GameState.alliances && GameState.alliances[m.name]?.loyal) return false;
    const partyDiff = m.party === GameState.player.party ? -1 : 1;
    return partyDiff > 0;
  }).sort((a, b) => b.influence - a.influence);

  const potentialAllies = GameState.congress.filter(m => {
    if (GameState.alliances && GameState.alliances[m.name]?.loyal) return false;
    if (m.party === GameState.player.party) return true;
    return Math.abs(m.ideology - GameState.player.ideology) < 30;
  }).sort((a, b) => {
    const aMatch = a.party === GameState.player.party ? 1 : 0;
    const bMatch = b.party === GameState.player.party ? 1 : 0;
    return bMatch - aMatch;
  });

  function renderCoalitionCard(m) {
    const partyTag = m.party === 'Democrat' ? 'democrat' : m.party === 'Republican' ? 'republican' : 'independent';
    const isAllied = GameState.alliances && GameState.alliances[m.name]?.loyal;
    const ideologyLabel = getMemberIdeologyLabel(m.ideology);
    const favorPercent = m.favorWithPlayer || 0;
    
    return `<div class="member-card" style="${isAllied ? 'border-left:3px solid #2ecc71;' : ''}">
      <div class="member-header">
        <span class="member-name">${m.name} ${partyTag}</span>
        <span style="color:#888; font-size:0.8em;">${m.influence} infl</span>
      </div>
      <div class="member-info">
        ${ideologyLabel} | ${m.personality.type}<br>
        Favor: ${favorPercent}% | Loyalty: ${m.loyalty}%
        ${isAllied ? '<br><span style="color:#2ecc71;">✅ Allied to coalition</span>' : ''}
      </div>
      ${!isAllied ? `
      <div class="lobby-actions">
        <button class="lobby-btn" onclick="openAllianceOfferModal(${GameState.congress.indexOf(m)})">🤝 Make Offer</button>
      </div>` : '<div style="color:#888; font-size:0.8em; padding:8px;">Already in your coalition</div>'}
    </div>`;
  }

  if (potentialAllies.length > 0) {
    html += `<h4 style="color:#2ecc71; margin:16px 0 8px 0;">🟢 Potential Allies (${potentialAllies.length})</h4>`;
    html += `<p style="color:#888; font-size:0.75em; margin-bottom:8px;">Make offers to recruit them into your coalition.</p>`;
    potentialAllies.forEach(m => { html += renderCoalitionCard(m); });
  }

  if (undecideds.length > 0) {
    html += `<h4 style="color:#f39c12; margin:16px 0 8px 0;">🟡 Undecided (${undecideds.length})</h4>`;
    undecideds.forEach(m => { html += renderCoalitionCard(m); });
  }

  if (opposers.length > 0) {
    html += `<h4 style="color:#e74c3c; margin:16px 0 8px 0;">❌ Opposing (${opposers.length})</h4>`;
    opposers.slice(0, 8).forEach(m => { html += renderCoalitionCard(m); });
    if (opposers.length > 8) {
      html += `<p style="color:#666; font-size:0.8em;">...and ${opposers.length - 8} more members</p>`;
    }
  }

  html += `<div style="margin-top:12px;"><button class="modal-btn secondary" onclick="openLobbyModal()">← Back to Lobby Options</button><button class="modal-close" style="float:right;" onclick="closeModal()">Close</button></div>`;
  showModal(html);
}

function lobbyMemberForCoalition(memberIdx) {
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (GameState.alliances && GameState.alliances[member.name]?.loyal) {
    addLog('event', 'Already Allied', `${member.name} is already part of your coalition.`);
    return;
  }
  if (GameState.actionsLeft <= 0) return;

  GameState.actionsLeft--;
  GameState.player.membersLobbied++;
  
  const partyMatch = member.party === GameState.player.party ? 0.35 : 0;
  const favorBonus = (member.favorWithPlayer || 0) / 250;
  const influenceBonus = GameState.player.influence / 500;
  const ideologyMatch = 1 - (Math.abs(member.ideology - GameState.player.ideology) / 100);
  const partyBonus = partyMatch * 0.4;
  const pressurePenalty = (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) ? 0.2 : 0;

  let successChance = 0.35 + partyBonus + favorBonus + influenceBonus * 0.3 + (ideologyMatch * 0.2) - pressurePenalty;

  if (member.personality.type === 'Loyal Party Member') successChance += 0.15;
  if (member.personality.type === 'Corrupt') successChance -= 0.1;
  if (member.personality.type === 'Principled') successChance -= 0.15;
  if (member.personality.type === 'Swing Voter') successChance += 0.1;

  successChance = clamp(successChance, 0.1, 0.85);
  const roll = Math.random();

  let responseType, resultText, success;

  if (roll < successChance) {
    responseType = 'yes';
    success = true;
    
    // Add to coalition
    if (!GameState.alliances) GameState.alliances = {};
    GameState.alliances[member.name] = { loyal: true, joinedTurn: GameState.turn };
    
    member.loyalty = clamp(member.loyalty + rand(12, 30), 0, 100);
    member.favorWithPlayer += rand(10, 20);
    GameState.player.influence += rand(2, 5);

    resultText = `You approach ${member.name} and they agree to join your coalition. They say: "I support your vision and will work with you."`;
  } else if (roll < successChance + 0.3) {
    // Conditional - member wants a committee seat
    responseType = 'conditional';
    success = false;

    // Check committee availability
    const memberCommittees = Object.values(GameState.committees).filter(c => c.members.includes(member.name));
    const openCommittees = Object.values(GameState.committees).filter(c => !c.members.includes(member.name) && c.members.length < c.seats);
    const chairCommittees = memberCommittees.filter(c => c.chair !== member.name);

    let demand;
    if (chairCommittees.length > 0 && Math.random() < 0.5) {
      demand = pick(chairCommittees);
      resultText = `${member.name} considers your offer: "I'll join your coalition, but <strong>I want to be chair of ${demand.name}</strong>."`;
    } else if (openCommittees.length > 0 && Math.random() < 0.4) {
      demand = pick(openCommittees);
      resultText = `${member.name} considers your offer: "I'll join your coalition, but <strong>I want a seat on ${demand.name}</strong>."`;
    } else {
      resultText = `${member.name} considers your offer: "I'm interested, but I need more from you before joining."`;
    }

    member.lobbyResult = { billId: null, responseType: 'conditional', success: false, committeeDemand: demand ? demand.id : null, requestType: demand ? demand.name : null };
  } else {
    responseType = 'no';
    success = false;
    member.favorWithPlayer = clamp(member.favorWithPlayer - rand(5, 15), 0, 100);
    GameState.player.approval = clamp(GameState.player.approval - rand(2, 4), 0, 100);
    GameState.pressureRelations[member.name] = 3;
    member.favorWithPlayer = clamp(member.favorWithPlayer - rand(8, 12), 0, 100);

    resultText = `${member.name} declines the alliance offer: "I don't trust your leadership yet. Our ideologies are too different."`;
    member.lobbyResult = { billId: null, responseType: 'no', success: false };
  }

  const responseLabels = { yes: '✅ Agreed', conditional: '⚠️ Conditional', no: '❌ Refused' };

  if (success) {
    addLog('success', `${responseLabels[responseType]} — Alliance`,
      `${resultText}<br><span style="color:#888;">${member.name} loyalty → ${member.loyalty}% | Now allied to coalition</span>`);
  } else if (responseType === 'conditional') {
    addLog('event', `${responseLabels[responseType]} — Alliance`,
      `${resultText}<br><span style="color:#f39c12;">They want: ${GameState.alliances[member.name]?.committeeDemand ? 'a committee seat' : 'more from you'}</span>` +
      `<br><button class="modal-btn secondary" onclick="closeModal(); openCommitteeBoard()">Visit Committees →</button>`);
  } else {
    addLog('failure', `${responseLabels[responseType]} — Alliance`,
      `${resultText}<br><span style="color:#e74c3c;">Relations strained for 3 turns</span>`);
  }

  updateUI();
  openLobbyForCoalition();
  checkRank();
}

function lobbyMemberNew(memberIdx, billId, approach) {
  const member = GameState.congress[memberIdx];
  if (!member) return;
  if (member.lobbied && member.lobbiedBillId === billId) return;
  if (GameState.actionsLeft <= 0) return;

  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  member.lobbied = true;
  member.lobbiedBillId = billId;
  GameState.actionsLeft--;
  GameState.player.membersLobbied++;

  const ideologyMatch = 1 - (Math.abs(member.ideology - GameState.player.ideology) / 100);
  const partyMatch = member.party === GameState.player.party ? 0.3 : 0;
  const influenceBonus = GameState.player.influence / 500;
  const favorBonus = member.favorWithPlayer / 300;
  const popSupportBonus = (GameState.player.populationSupport || 0) / 300;
  const pressurePenalty = (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) ? 0.15 : 0;

  let successChance = 0;
  switch(approach) {
    case 'convince':
      successChance = 0.25 + ideologyMatch * 0.3 + partyMatch + influenceBonus * 0.2 + popSupportBonus - pressurePenalty;
      if (member.personality.type === 'Principled') successChance += 0.15;
      if (member.personality.type === 'Ideological') successChance -= 0.1;
      break;
    case 'promise':
      successChance = 0.2 + partyMatch + favorBonus + influenceBonus * 0.15 + popSupportBonus - pressurePenalty;
      if (member.personality.type === 'Corrupt') successChance += 0.3;
      if (member.personality.type === 'Principled') successChance -= 0.15;
      if (member.personality.type === 'Swing Voter') successChance += 0.1;
      GameState.player.politicalCapital -= 3;
      break;
    case 'pressure':
      successChance = 0.12 + partyMatch * 1.5 + influenceBonus * 0.3 + popSupportBonus;
      if (member.personality.type === 'Loyal Party Member') successChance += 0.2;
      if (member.personality.type === 'Principled') successChance -= 0.3;
      if (member.personality.type === 'Ambitious') successChance += 0.1;
      break;
  }

  successChance = clamp(successChance, 0.05, 0.85);
  const roll = Math.random();

  let responseType, resultText, success;

  if (roll < successChance) {
    responseType = 'yes';
    success = true;
    member.loyalty = clamp(member.loyalty + rand(10, 25), 0, 100);
    member.favorWithPlayer += rand(5, 15);
    GameState.player.influence += rand(1, 3);

    switch(approach) {
      case 'convince':
        resultText = `You present compelling arguments about ${bill.name}. ${member.name} nods in agreement: "You make a strong case. I'll vote for this bill."`;
        break;
      case 'promise':
        GameState.promises.push({
          memberName: member.name,
          billName: bill.name,
          turnMade: GameState.turn,
          fulfilled: false,
          ideology: member.ideology,
          playerIdeology: GameState.player.ideology
        });
        resultText = `You promise to support ${member.name}'s future legislation (aligned with their ${getMemberIdeologyLabel(member.ideology)} ideology). They smile: "I'll hold you to that. Yes, I'll vote for ${bill.name}."`;
        break;
      case 'pressure':
        resultText = `You make it clear that opposing you will have consequences. ${member.name} weighs the options: "Fine. I'll vote for ${bill.name} — but I won't forget this."`;
        break;
    }
  } else if (roll < successChance + 0.25) {
    // Conditional — member wants either an amendment change OR a provision change
    responseType = 'conditional';
    success = false;

    // 50/50 chance — ask for a provision or a style amendment
    const billProvisions = bill.provisions || [];
    const allTemplateProvisions = (getBillTemplateByName(bill.name)?.provisions) || [];
    const availableProvisions = allTemplateProvisions.filter(p => !bill.provisionIds || !bill.provisionIds.includes(p.id));

    if (availableProvisions.length > 0 && Math.random() < 0.6) {
      // Ask for a provision
      const chosenProv = pick(availableProvisions);
      member.favorWithPlayer += rand(2, 5);
      resultText = `${member.name} considers your ${approach === 'convince' ? 'arguments' : approach === 'promise' ? 'offer' : 'pressure'}: `;
      resultText += `"I'll support ${bill.name} if you <strong>add</strong> the '${chosenProv.name}' provision to the bill."`;
      member.lobbyResult = { billId, responseType: 'conditional', success: false, requestedProvisionId: chosenProv.id };
    } else {
      // Ask for a style amendment
      let candidates;
      if (member.ideology < 40) {
        candidates = AMENDMENTS.filter(a => (a.supportMod.left || 0) >= 0);
      } else if (member.ideology > 60) {
        candidates = AMENDMENTS.filter(a => (a.supportMod.right || 0) >= 0);
      } else {
        candidates = AMENDMENTS.filter(a => (a.supportMod.center || 0) >= 0);
      }
      if (candidates.length === 0) candidates = [...AMENDMENTS];
      const existingIds = bill.amendmentIds || [];
      const newCandidates = candidates.filter(a => !existingIds.includes(AMENDMENTS.indexOf(a)));
      const chosenAmend = newCandidates.length > 0 ? pick(newCandidates) : pick(candidates);
      const amendIdx = AMENDMENTS.indexOf(chosenAmend);

      member.favorWithPlayer += rand(2, 5);
      resultText = `${member.name} considers your approach: `;
      if (existingIds.includes(amendIdx)) {
        resultText += `"I'll vote for ${bill.name}, but only if you <strong>remove</strong> the ${chosenAmend.icon} ${chosenAmend.name} amendment."`;
      } else {
        resultText += `"I'll vote for ${bill.name}, but only if you <strong>add</strong> the ${chosenAmend.icon} ${chosenAmend.name} amendment."`;
      }
      member.lobbyResult = { billId, responseType: 'conditional', success: false, requestedAmendmentId: amendIdx, requestType: existingIds.includes(amendIdx) ? 'remove' : 'add' };
    }
  } else {
    responseType = 'no';
    success = false;
    member.favorWithPlayer = clamp(member.favorWithPlayer - rand(2, 8), 0, 100);
    GameState.player.approval = clamp(GameState.player.approval - rand(1, 3), 0, 100);

    switch(approach) {
      case 'convince':
        resultText = `${member.name} shakes their head: "I've looked at ${bill.name} and I cannot support it. Our positions are too far apart."`;
        break;
      case 'promise':
        resultText = `${member.name} declines: "I appreciate the offer, but I cannot vote for ${bill.name} under any circumstances."`;
        break;
      case 'pressure':
        GameState.pressureRelations[member.name] = 3;
        member.favorWithPlayer = clamp(member.favorWithPlayer - rand(5, 15), 0, 100);
        resultText = `${member.name} pushes back angrily: "You dare threaten me? I will not vote for ${bill.name}, and I'll remember this."`;
        break;
    }
    member.lobbyResult = { billId, responseType: 'no', success: false };
  }

  const responseLabels = { yes: '✅ Agreed', conditional: '⚠️ Conditional', no: '❌ Refused' };
  const approachLabels = { convince: 'Convince', promise: 'Promise', pressure: 'Pressure' };

  if (success) {
    member.lobbyResult = { billId, responseType: 'yes', success: true };
    addLog('success', `${responseLabels[responseType]} — ${approachLabels[approach]}`,
      `${resultText}<br><span style="color:#888;">${member.name}'s loyalty → ${member.loyalty}% | Will vote FOR ${bill.name}</span>`);
  } else if (responseType === 'conditional') {
    addLog('event', `${responseLabels[responseType]} — ${approachLabels[approach]}`,
      `${resultText}<br><span style="color:#f39c12;">Use "🔧 Modify Bill Components" to satisfy ${member.name}.</span>`);
  } else {
    addLog('failure', `${responseLabels[responseType]} — ${approachLabels[approach]}`,
      `${resultText}<br><span style="color:#888;">${member.name} will vote AGAINst ${bill.name}</span>` +
      (GameState.pressureRelations[member.name] ? `<br><span style="color:#e74c3c;">⚡ Relations strained for ${GameState.pressureRelations[member.name]} turns</span>` : ''));
  }

  updateUI();
  openLobbyForBill(billId);
  checkRank();
}

// ============================================================
// SPEECHES
// ============================================================

function openSpeechModal(type) {
  if (GameState.actionsLeft <= 0) return;

  const typeLabel = type === 'chamber' ? '🎤 Address Colleagues' : '📺 Media Appearance';
  const typeIcon = type === 'chamber' ? '🎤' : '📺';
  let html = `<h2>${typeLabel}</h2>`;
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:16px;">Choose a topic for your ${type === 'chamber' ? 'chamber floor speech' : 'media appearance'}.</p>`;

  html += '<h4 style="color:#f39c12; margin:12px 0 8px 0;">📋 General Topics</h4>';
  TOPIC_CATEGORIES.forEach(topic => {
    html += `<div class="modal-option" onclick="executeSpeech('${type}', '${topic.id}', null)">
      <div class="opt-name">${topic.emoji} ${topic.name}</div>
      <div class="opt-detail">${topic.desc}</div>
    </div>`;
  });

  const activeBills = GameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  if (activeBills.length > 0) {
    html += '<h4 style="color:#2ecc71; margin:16px 0 8px 0;">📜 Speak for Your Active Bills</h4>';
    html += '<p style="color:#888; font-size:0.8em; margin-bottom:8px;">Speaking for a bill rallies support and sways undecided members.</p>';
    activeBills.forEach(bill => {
      html += `<div class="modal-option" onclick="executeSpeech('${type}', null, ${bill.id})" style="border-left:3px solid #2ecc71;">
        <div class="opt-name">📜 Speak for: ${bill.name}</div>
        <div class="opt-detail">Category: ${bill.category} | Rally support and influence fence-sitters</div>
      </div>`;
    });
  }

  html += '<button class="modal-close" onclick="closeModal()">Cancel</button>';
  showModal(html);
}

function executeSpeech(type, topicId, billId) {
  if (GameState.actionsLeft <= 0) return;
  closeModal();

  GameState.actionsLeft--;
  GameState.player.speechesGiven++;

  let topicName, topicEmoji;
  let inflMod = 1.0, repMod = 1.0, appMod = 1.0;

  if (topicId) {
    const topic = TOPIC_CATEGORIES.find(t => t.id === topicId);
    topicName = topic ? topic.name : topicId;
    topicEmoji = topic ? topic.emoji : '📋';
    inflMod = topic ? topic.inflBonus : 1.0;
    repMod = topic ? topic.repBonus : 1.0;
    appMod = topic ? topic.appBonus : 1.0;
  } else if (billId) {
    const bill = GameState.bills.find(b => b.id === billId);
    topicName = bill ? bill.name : 'active legislation';
    topicEmoji = '📜';
    inflMod = 1.0;
    repMod = 0.9;
    appMod = 1.1;
  } else {
    topicName = 'the issues facing the nation';
    topicEmoji = '📋';
  }

  if (type === 'chamber') {
    executeChamberSpeech(topicName, topicEmoji, inflMod, repMod, appMod, billId);
  } else {
    executeMediaSpeech(topicName, topicEmoji, inflMod, repMod, appMod, billId);
  }

  updateUI();
  checkRank();
}

function executeChamberSpeech(topicName, topicEmoji, inflMod, repMod, appMod, billId) {
  const influenceGain = Math.round(rand(3, 8) * inflMod);
  const reputationGain = Math.round(rand(2, 5) * repMod);
  const approvalGain = Math.round(rand(1, 3) * appMod);

  GameState.player.influence += influenceGain;
  GameState.player.reputation += reputationGain;
  GameState.player.approval = clamp(GameState.player.approval + approvalGain, 0, 100);

  GameState.congress.forEach(member => {
    if (member.party === GameState.player.party) {
      const loyaltyBoost = Math.random() < 0.4 ? rand(3, 8) : 0;
      member.loyalty = clamp(member.loyalty + loyaltyBoost, 0, 100);
      if (loyaltyBoost > 0) {
        member.favorWithPlayer += rand(2, 5);
      }
    } else {
      if (Math.random() < 0.15) {
        member.favorWithPlayer += rand(1, 4);
      }
    }
  });

  let billSupportMsg = '';
  if (billId) {
    const bill = GameState.bills.find(b => b.id === billId);
    if (bill) {
      let actuallySwayed = 0;
      GameState.congress.forEach(member => {
        if (member.party !== GameState.player.party && !member.lobbied && Math.random() < 0.25) {
          member.favorWithPlayer += rand(3, 7);
          member.loyalty = clamp(member.loyalty + rand(2, 5), 0, 100);
          actuallySwayed++;
        }
      });
      bill.difficulty = clamp(bill.difficulty - 0.03, 0.05, 1.0);
      billSupportMsg = `<br><span style="color:#2ecc71;">📜 Bill support boosted! ~${actuallySwayed} members swayed. Difficulty reduced.</span>`;
    }
  }

  const chamberSpeeches = [
    `You take the chamber floor to deliver a powerful address on ${topicEmoji} ${topicName}, your voice echoing through the hall.`,
    `Rising to speak on the House floor, you present a compelling case for action on ${topicEmoji} ${topicName}.`,
    `You command the attention of the chamber with a passionate speech on ${topicEmoji} ${topicName}, members leaning forward in their seats.`,
    `Addressing your colleagues on the chamber floor, you lay out a vision for ${topicEmoji} ${topicName} that transcends party lines.`,
    `The chamber falls silent as you deliver a forceful argument on ${topicEmoji} ${topicName}, making your case to fellow representatives.`
  ];

  const msg = pick(chamberSpeeches);
  addLog('action', '🎤 Chamber Speech Delivered', `${msg}${billSupportMsg}<br><span style="color:#888;">Influence +${influenceGain} | Reputation +${reputationGain} | Approval +${approvalGain} | Chamber influence spread to colleagues</span>`);

  if (Math.random() < 0.4) {
    const headlines = [
      `"${GameState.player.name}'s chamber speech on ${topicName} signals rising influence" - Capitol Hill Report`,
      `"Colleagues swayed by ${GameState.player.name}'s floor address on ${topicName}" - The Legislative Times`,
      `"A chamber speech that shifts dynamics" - ${GameState.player.name}'s ${topicName} address draws praise`,
      `"${GameState.player.name} uses House floor to unite members on ${topicName}" - Washington Desk`
    ];
    addLog('headline', HEADLINES[pick(HEADLINES.length)], pick(headlines));
  }
}

function executeMediaSpeech(topicName, topicEmoji, inflMod, repMod, appMod, billId) {
  const speechTypes = [
    { type: 'TV interview', emoji: '📺', outlet: ['CNN', 'Fox News', 'MSNBC', 'BBC America', 'NPR'] },
    { type: 'campaign rally', emoji: '🎉', outlet: ['your supporters', 'the public', 'citizens of your state'] },
    { type: 'press conference', emoji: '🎤', outlet: ['the press corps', 'national media', 'the American people'] }
  ];
  const speechType = pick(speechTypes);

  const influenceGain = Math.round(rand(1, 4) * inflMod);
  const reputationGain = Math.round(rand(3, 7) * repMod);
  const approvalGain = Math.round(rand(3, 10) * appMod);

  GameState.player.influence += influenceGain;
  GameState.player.reputation += reputationGain;
  GameState.player.approval = clamp(GameState.player.approval + approvalGain, 0, 100);

  const popSupportGain = rand(5, 15);
  if (!GameState.player.populationSupport) {
    GameState.player.populationSupport = 0;
  }
  GameState.player.populationSupport += popSupportGain;
  GameState.player.populationSupport = clamp(GameState.player.populationSupport, 0, 150);

  let billSupportMsg = '';
  if (billId) {
    const bill = GameState.bills.find(b => b.id === billId);
    if (bill) {
      let swayedCount = 0;
      GameState.congress.forEach(member => {
        if (Math.random() < 0.20) {
          member.favorWithPlayer += rand(3, 10);
          member.loyalty = clamp(member.loyalty + rand(2, 8), 0, 100);
          swayedCount++;
        }
      });
      bill.difficulty = clamp(bill.difficulty - 0.05, 0.05, 1.0);
      billSupportMsg = `<br><span style="color:#2ecc71;">📜 Media coverage boosts bill! ~${swayedCount} members influenced. Difficulty reduced.</span>`;
    }
  }

  const mediaSpeeches = [
    `${speechType.emoji} You appear on ${speechType.outlet} for a televised ${speechType.type} on ${topicEmoji} ${topicName}, reaching millions of viewers.`,
    `${speechType.emoji} Standing before the microphones at a ${speechType.type}, you speak directly to the people about ${topicEmoji} ${topicName}.`,
    `${speechType.emoji} In a nationally broadcast ${speechType.type}, you paint a urgent picture of what needs to be done on ${topicEmoji} ${topicName}.`,
    `${speechType.emoji} You take the stage at a ${speechType.type}, your words on ${topicEmoji} ${topicName} picked up by media nationwide.`,
    `${speechType.emoji} The cameras roll as you deliver a stirring message on ${topicEmoji} ${topicName} at your ${speechType.type}.`
  ];

  const msg = pick(mediaSpeeches);
  addLog('action', `${speechType.emoji} Media Appearance`, `${msg}${billSupportMsg}<br><span style="color:#888;">Influence +${influenceGain} | Reputation +${reputationGain} | Approval +${approvalGain} | Population Support +${popSupportGain}</span>`);

  const headlines = [
    `"${GameState.player.name} electrifies ${topicName} debate with ${speechType.type}" - CNN Political Analysis`,
    `"${GameState.player.name}'s ${topicName} rally draws massive crowds" - National News Network`,
    `"The ${topicName} message: ${GameState.player.name} connects with frustrated voters" - The Politic`,
    `"${speechType.outlet}: ${GameState.player.name} delivers rousing ${topicName} address" - Media Watch`,
    `"${GameState.player.name} goes public on ${topicName} — millions watch" - Broadcast Herald`,
    `"From ${speechType.type}: ${GameState.player.name}'s ${topicName} message resonates nationwide" - The Daily Wire Report`
  ];
  addLog('headline', HEADLINES[pick(HEADLINES.length)], pick(headlines));
}

// ============================================================
// TRADE FAVOR
// ============================================================
function tradeFavor() {
  if (GameState.actionsLeft <= 0) return;
  if (GameState.player.politicalCapital < 3) {
    addLog('failure', '❌ Trade Favor', 'Not enough political capital. You need at least 3.');
    return;
  }

  GameState.actionsLeft--;
  GameState.player.politicalCapital -= 3;

  const target = pick(GameState.congress);
  const favorGain = rand(10, 25);
  target.favorWithPlayer += favorGain;
  target.loyalty = clamp(target.loyalty + rand(5, 10), 0, 100);

  const success = favorGain > 15;

  if (success) {
    GameState.player.influence += 2;
    addLog('success', '🤝 Favor Traded', `You extend an olive branch to ${target.name}. They appreciate the gesture.<br><span style="color:#888;">Favor +${favorGain}</span>`);
  } else {
    addLog('failure', '🤝 Favor Rejected', `${target.name} remains unmoved by your overture.<br><span style="color:#888;">Favor +${favorGain} (marginal)</span>`);
  }

  updateUI();
}

// ============================================================
// VIEW FUNCTIONS
// ============================================================
function viewMembers() {
  renderMemberDirectory('');
}

function renderMemberDirectory(searchTerm) {
  const partyCounts = {};
  GameState.congress.forEach(m => { partyCounts[m.party] = (partyCounts[m.party] || 0) + 1; });

  let html = '<h2>👥 Congress Directory</h2>';

  const speaker = GameState.congress.find(m => m.name === GameState.speaker);
  if (speaker) {
    const sp = speaker.party.toLowerCase();
    html += `<div style="background:#0f3460; border:1px solid #e94560; border-radius:8px; padding:10px 14px; margin-bottom:12px; display:flex; justify-content:space-between; align-items:center;">
      <span style="color:#e94560; font-weight:700;">🗳️ Speaker of the House</span>
      <span><strong>${speaker.name}</strong> <span class="member-party-tag ${sp}">${speaker.party}</span></span>
    </div>`;
  }

  html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Total: ${GameState.congress.length} members | `;
  html += `<span style="color:#2980b9;">Democrats: ${partyCounts.Democrat || 0}</span> | `;
  html += `<span style="color:#c0392b;">Republicans: ${partyCounts.Republican || 0}</span> | `;
  html += `<span style="color:#f39c12;">Independents: ${partyCounts.Independent || 0}</span></p>`;

  // Search bar
  html += `<div style="margin-bottom:12px;">
    <input type="text" id="member-search" placeholder="🔍 Search by name..." value="${searchTerm}" 
      oninput="renderMemberDirectory(this.value)" 
      style="width:100%; padding:10px 14px; background:#0f3460; border:1px solid #1a4a8a; border-radius:8px; color:#fff; font-size:0.9em; outline:none;">
  </div>`;

  // Filter members by search
  const allMembers = GameState.congress.filter(m => {
    if (!searchTerm) return true;
    return m.name.toLowerCase().includes(searchTerm.toLowerCase());
  }).sort((a, b) => {
    // Show allied members first, then same party, then by influence
    const aAllied = GameState.alliances && GameState.alliances[a.name] && GameState.alliances[a.name].loyal ? 1 : 0;
    const bAllied = GameState.alliances && GameState.alliances[b.name] && GameState.alliances[b.name].loyal ? 1 : 0;
    if (aAllied !== bAllied) return bAllied - aAllied;
    if (a.party === b.party) return b.influence - a.influence;
    if (a.party === GameState.player.party) return -1;
    if (b.party === GameState.player.party) return 1;
    return 0;
  });

  if (allMembers.length === 0) {
    html += '<div style="color:#888; text-align:center; padding:20px;">No members found matching your search.</div>';
  } else {
    allMembers.forEach(member => {
      const partyTag = member.party === 'Democrat' ? 'democrat' : member.party === 'Republican' ? 'republican' : 'independent';
      const isAllied = GameState.alliances && GameState.alliances[member.name] && GameState.alliances[member.name].loyal;
      const alliedTag = isAllied ? '<span style="color:#2ecc71; font-size:0.75em;">🤝 Allied</span>' : '';
      const memberIdx = GameState.congress.indexOf(member);
      const canProposeAlliance = !isAllied && typeof proposeAlliance === 'function';

      html += `<div class="member-card" style="${isAllied ? 'border-left:3px solid #2ecc71;' : ''}">
        <div class="member-header">
          <span class="member-name">${member.name}</span>
          <span class="member-party-tag ${partyTag}">${member.party}</span>
          <span style="color:#888; font-size:0.8em;">${member.influence} infl</span>
        </div>
        <div class="member-info">
          ${getMemberIdeologyLabel(member.ideology)} | ${member.personality.type} | Loyalty: ${member.loyalty}% | Favor: ${member.favorWithPlayer}%
          ${alliedTag}
        </div>
        <div class="lobby-actions" style="margin-top:6px;">
          ${canProposeAlliance ? `<button class="lobby-btn" onclick="closeModal(); openAllianceOfferModal(${memberIdx})">🤝 Make Offer</button>` : ''}
          ${isAllied ? `<button class="lobby-btn" onclick="closeModal(); strengthenAlliance(${memberIdx})">💪 Strengthen</button>` : ''}
          <button class="lobby-btn" onclick="closeModal(); tradeFavorWithMember(${memberIdx})">🤝 Trade Favor</button>
        </div>
      </div>`;
    });
  }

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

function viewStats() {
  const rank = getCurrentRank();
  let html = `<h2>📊 Career Statistics</h2>`;
  html += `<p style="margin-bottom:16px;"><strong>${GameState.player.name}</strong> — ${GameState.player.state} | ${GameState.player.party}</p>`;

  html += `<div style="background:#0f3460; border-radius:8px; padding:16px; margin-bottom:12px;">`;
  html += `<h4 style="color:#e94560;">Current Rank: ${rank.name}</h4>`;
  html += `<p style="color:#888; font-size:0.85em;">Next: ${RANKS[Math.min(rank.idx + 1, RANKS.length - 1)].name} (need ${RANKS[Math.min(rank.idx + 1, RANKS.length - 1)].req} influence)</p>`;
  html += `</div>`;

  const activePromises = GameState.promises.filter(p => !p.fulfilled).length;
  const fulfilledPromises = GameState.promises.filter(p => p.fulfilled).length;

  const stats = [
    ['Influence', GameState.player.influence],
    ['Reputation', GameState.player.reputation],
    ['Approval', GameState.player.approval + '%'],
    ['Population Support', (GameState.player.populationSupport || 0).toFixed(0) + '/150'],
    ['Political Capital', GameState.player.politicalCapital],
    ['Turn', GameState.turn],
    ['Bills Passed', GameState.player.billsPassed],
    ['Bills Failed', GameState.player.billsFailed],
    ['Members Lobbied', GameState.player.membersLobbied],
    ['Speeches Given', GameState.player.speechesGiven],
    ['Active Promises', activePromises],
    ['Fulfilled Promises', fulfilledPromises]
  ];

  stats.forEach(([label, value]) => {
    html += `<div style="display:flex; justify-content:space-between; padding:6px 0; border-bottom:1px solid #1a4a8a;">
      <span style="color:#888;">${label}</span>
      <span style="color:#fff; font-weight:600;">${value}</span>
    </div>`;
  });

  html += `<p style="margin-top:16px; color:#666; font-size:0.8em;">Policy Ideology: ${getMemberIdeologyLabel(GameState.player.ideology)} (Player: ${GameState.player.ideology})</p>`;

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

// ============================================================
// ALLIANCE TAB
// ============================================================
function viewAlliance() {
  if (!GameState.congress) return;
  
  const allies = GameState.congress
    .filter(m => GameState.alliances[m.name] && GameState.alliances[m.name].loyal)
    .sort((a, b) => b.influence - a.influence);
  
  const potentialAllies = GameState.congress
    .filter(m => !GameState.alliances[m.name]?.loyal)
    .sort((a, b) => {
      const aMatch = a.party === GameState.player.party ? 1 : 0;
      const bMatch = b.party === GameState.player.party ? 1 : 0;
      if (aMatch !== bMatch) return bMatch - aMatch;
      return Math.abs(a.ideology - GameState.player.ideology) - Math.abs(b.ideology - GameState.player.ideology);
    });
  
  let html = `<h2>🤝 Political Alliance</h2>`;
  
  // Coalition stats
  html += `<div class="alliance-header">
    <h2>🤝 Your Coalition</h2>
    <div class="alliance-stats">
      <span>${allies.length}</span> allies | Influence bonus: <span>+${allies.length * 2}%</span> vote influence
    </div>
  </div>`;
  
  // Allied members section
  html += `<div class="alliance-section-title">🟢 Your Allies (${allies.length})</div>`;
  
  if (allies.length === 0) {
    html += `<div class="no-allies-message">
      <p>No allies yet. Build alliances by lobbying and trading favors.</p>
      <p class="tip">Tip: Members from your party are easier to ally with.</p>
    </div>`;
  } else {
    allies.forEach(member => {
      const partyTag = member.party === 'Democrat' ? 'democrat' : member.party === 'Republican' ? 'republican' : 'independent';
      const joinedTurn = GameState.alliances[member.name].joinedTurn;
      const turnsAllied = GameState.turn - joinedTurn;
      
      html += `<div class="alliance-member-card">
        <div class="member-name">
          ${member.name} <span class="member-party-tag ${partyTag}">${member.party}</span>
        </div>
        <div class="member-details">
          <span>⚡ Influence: ${member.influence || 0}</span>
          <span>🤝 Favor: ${member.favorWithPlayer || 0}</span>
          <span>📅 Allied ${turnsAllied} turn(s)</span>
        </div>
      </div>`;
    });
  }
  
  // Potential allies section
  html += `<div class="alliance-section-title">🟡 Potential Allies (${potentialAllies.length})</div>`;
  
  potentialAllies.forEach(member => {
    const partyTag = member.party === 'Democrat' ? 'democrat' : member.party === 'Republican' ? 'republican' : 'independent';
    const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
    const partyMatch = member.party === GameState.player.party;
    
    let chanceClass = 'low';
    let chanceText = 'Low';
    
    if (partyMatch && ideologyDiff < 30) {
      chanceClass = 'high';
      chanceText = 'High';
    } else if (partyMatch || ideologyDiff < 50) {
      chanceClass = 'medium';
      chanceText = 'Medium';
    }
    
    const memberIdx = GameState.congress.indexOf(member);
    
    html += `<div class="alliance-member-card">
      <div class="member-name">
        ${member.name} <span class="member-party-tag ${partyTag}">${member.party}</span>
      </div>
      <div class="member-details">
        <span>⚡ Influence: ${member.influence || 0}</span>
        <span>💭 Ideology: ${ideologyDiff < 30 ? 'Close' : ideologyDiff < 50 ? 'Somewhat Close' : 'Divergent'}</span>
        <span class="ally-chance ${chanceClass}">${chanceText} chance</span>
      </div>
      <div style="margin-top: 8px;">
        <button class="lobby-btn" onclick="closeModal(); openAllianceOfferModal(${memberIdx})" style="width: 100%;">
          🤝 Make Offer
        </button>
      </div>
    </div>`;
  });
  
  showModal(html);
}

// ============================================================
// RANK & PROGRESSION
// ============================================================
function getCurrentRank() {
  let current = RANKS[0];
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (GameState.player.influence >= RANKS[i].req) {
      current = RANKS[i];
      break;
    }
  }
  return { ...current, idx: RANKS.indexOf(current) };
}

function checkRank() {
  const rank = getCurrentRank();
  GameState.player.rank = rank.idx;

  if (rank.idx >= RANKS.length - 1 && !GameState.won) {
    GameState.won = true;
    GameState.player.reputation += 50;
    setTimeout(() => {
      document.getElementById('win-screen').classList.add('active');
      document.getElementById('win-text').textContent =
        `${GameState.player.name} has risen from ${RANKS[0].name} to Speaker of the House! ` +
        `After ${GameState.turn} turns, ${GameState.player.billsPassed} bills passed, and a legacy forged.`;
    }, 1000);
  }
}

// ============================================================
// TURN SYSTEM
// ============================================================
function nextTurn() {
  GameState.turn++;
  GameState.actionsLeft = GameState.maxActions;

  GameState.congress.forEach(m => {
    m.lobbied = false;
    m.lobbiedBillId = null;
  });

  for (const memberName in GameState.pressureRelations) {
    GameState.pressureRelations[memberName]--;
    if (GameState.pressureRelations[memberName] <= 0) {
      delete GameState.pressureRelations[memberName];
      const member = GameState.congress.find(m => m.name === memberName);
      if (member) {
        addLog('event', '🤝 Relations Improved', `${memberName} is no longer holding a grudge from previous pressure.`);
      }
    }
  }

  const passiveInf = Math.floor(GameState.player.reputation / 20);
  GameState.player.influence += passiveInf;

  if (Math.random() < 0.4) {
    triggerRandomEvent();
  }

  GameState.bills.forEach(bill => {
    if (bill.status === 'introduced') {
      if (Math.random() < 0.3) {
        addLog('event', 'Bill Development', `${bill.name} gains attention in committee discussions.`);
      }
    }
  });

  GameState.congress.forEach(member => {
    if (member.party !== GameState.player.party) {
      member.loyalty = clamp(member.loyalty - rand(0, 3), 0, 100);
    }
  });

  GameState.player.approval = clamp(GameState.player.approval + rand(-2, 2), 5, 95);

  checkRank();
  updateUI();

  addLog('event', `⏰ Turn ${GameState.turn} Begins`,
    `Your actions reset. ${GameState.maxActions} actions available.` +
    (Object.keys(GameState.pressureRelations).length > 0 ? `<br><span style="color:#e74c3c;">⚡ Strained relations with ${Object.keys(GameState.pressureRelations).length} member(s)</span>` : ''));

  if (GameState.turn % 3 === 0 && !GameState.won) {
    setTimeout(() => triggerFloorVoteBill(), 400);
  }
}

function triggerRandomEvent() {
  const event = pick(RANDOM_EVENTS);
  const result = event.effect(GameState);

  addLog('random', event.title, `${event.headline}<br><span style="color:#aaa;">${result}</span>`);
  addLog('headline', HEADLINES[pick(HEADLINES.length)], event.headline);
}

// ============================================================
// UI UPDATES
// ============================================================
function updateUI() {
  const p = GameState.player;
  const rank = getCurrentRank();

  const avatarEl = document.getElementById('player-avatar');
  avatarEl.textContent = p.name.split(' ').map(w => w[0]).join('').substring(0, 2);
  avatarEl.className = '';
  avatarEl.classList.add(p.party.toLowerCase());

  document.getElementById('player-name-display').textContent = p.name;
  document.getElementById('player-rank-display').textContent = `★ ${rank.name}`;
  document.getElementById('player-party-display').textContent = `${p.party} · ${p.state} · Ideology: ${getMemberIdeologyLabel(p.ideology)}`;

  const maxInfluence = 200;
  const maxReputation = 150;
  document.getElementById('influence-bar').style.width = `${Math.min(100, (p.influence / maxInfluence) * 100)}%`;
  document.getElementById('influence-val').textContent = p.influence;
  document.getElementById('reputation-bar').style.width = `${Math.min(100, (p.reputation / maxReputation) * 100)}%`;
  document.getElementById('reputation-val').textContent = p.reputation;
  document.getElementById('approval-bar').style.width = `${p.approval}%`;
  document.getElementById('approval-val').textContent = p.approval + '%';

  document.getElementById('turn-number').textContent = GameState.turn;

  const activeBills = GameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  document.getElementById('call-vote-btn').disabled = activeBills.length === 0 || GameState.actionsLeft <= 0;

  updateBillTrackers();
}

function updateBillTrackers() {
  const container = document.getElementById('bill-trackers');
  const activeBills = GameState.bills.filter(b => b.status !== 'passed' && b.status !== 'failed');
  const recentBills = GameState.bills.slice(-4);
  const displayBills = [...new Set([...activeBills, ...recentBills.slice(-3)])];

  if (displayBills.length === 0) {
    container.innerHTML = '<div style="color:#666; font-size:0.85em;">No active bills. Introduce one to get started!</div>';
    return;
  }

  container.innerHTML = displayBills.map(bill => {
    const supportCount = bill.status === 'passed' ? GameState.congress.length : bill.status === 'failed' ? 0 : calculateSupport(bill);
    const supportPct = Math.round((supportCount / GameState.congress.length) * 100);
    const totalMembers = GameState.congress.length;
    const isActive = bill.status === 'introduced' || bill.status === 'lobbying' || bill.status === 'voting';
    const statusClass = bill.status;
    const statusLabel = bill.status === 'introduced' ? 'Introduced' :
                       bill.status === 'lobbying' ? 'Lobbying' :
                       bill.status === 'voting' ? 'Voting' :
                       bill.status === 'passed' ? '✅ Passed' : '❌ Failed';

    const yesCount = GameState.congress.filter(m => m.lobbyResult && m.lobbyResult.billId === bill.id && (m.lobbyResult.success || m.lobbyResult.responseType === 'yes')).length;
    const conditionalCount = GameState.congress.filter(m => m.lobbyResult && m.lobbyResult.billId === bill.id && m.lobbyResult.responseType === 'conditional').length;

    let amendmentsHtml = '';
    if (bill.amendments && bill.amendments.length > 0) {
      const amendList = bill.amendments.map(a => `${a.icon}`).join(' ');
      amendmentsHtml = `<div class="bill-amendments">${amendList}</div>`;
    }

    let provisionsHtml = '';
    if (bill.provisions && bill.provisions.length > 0) {
      const provList = bill.provisions.map(p => `${p.type === 'funding' ? '💰' : '📋'} ${p.name}${p.amount ? ' ($' + p.amount + 'M)' : ''}`).join(', ');
      provisionsHtml = `<div class="bill-provisions" style="font-size:0.75em; color:#3498db; margin-top:4px;">${provList}</div>`;
    }

    let lobbyStatusHtml = '';
    if (yesCount > 0) {
      lobbyStatusHtml += `<span style="color:#2ecc71; font-size:0.75em;">✅ ${yesCount} committed yes</span> `;
    }
    if (conditionalCount > 0) {
      lobbyStatusHtml += `<span style="color:#f39c12; font-size:0.75em;">⚠️ ${conditionalCount} conditional</span> `;
    }

    const modifyBtn = isActive ? `<button class="bill-modify-btn" onclick="event.stopPropagation(); openModifyAmendmentsModal(${bill.id})" style="font-size:0.7em; padding:2px 8px; margin-top:6px; background:#1a4a8a; color:#fff; border:1px solid #3498db; border-radius:4px; cursor:pointer;">🔧 Modify Components</button>` : '';

    const clickAttr = isActive ? `onclick="viewBillSupport(${bill.id})" style="cursor:pointer;"` : '';

    return `<div class="bill-card" ${clickAttr}>
      <div class="bill-name">${bill.name}</div>
      <span class="bill-status ${statusClass}">${statusLabel}</span>
      <div class="bill-stats">${bill.votesFor || 0} For / ${bill.votesAgainst || 0} Against | Support: ~${supportCount}/${totalMembers} members (${supportPct}%)</div>
      <div class="bill-progress"><div class="bill-progress-fill" style="width:${supportPct}%"></div></div>
      ${amendmentsHtml}
      ${provisionsHtml}
      ${lobbyStatusHtml ? '<div class="bill-lobby-status">' + lobbyStatusHtml + '</div>' : ''}
      <div class="bill-category">Category: ${bill.category} | Difficulty: ${'⭐'.repeat(Math.ceil(bill.difficulty * 5))}</div>
      ${modifyBtn}
      ${isActive ? '<div style="color:#f39c12; font-size:0.75em; margin-top:4px;">👆 Click for detailed whip count</div>' : ''}
    </div>`;
  }).join('');
}

// ============================================================
// BILL SUPPORT DETAIL VIEW
// ============================================================
function getBillMemberSupport(bill) {
  const amendmentBonuses = getAmendmentBonuses(bill);

  const results = [];
  GameState.congress.forEach(member => {
    let chance = 0.5;

    if (member.party === GameState.player.party) chance += 0.3;
    else chance -= 0.2;

    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) + ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    if (member.personality.type === 'Loyal Party Member' && member.party === GameState.player.party) chance += 0.2;
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) chance += 0.25;
    if (member.personality.type === 'Principled') chance += (1 - bill.difficulty) * 0.1;
    if (member.personality.type === 'Swing Voter') chance += (member.favorWithPlayer / 100) * 0.2;

    chance += (GameState.player.influence / 200) * 0.15;
    chance += (GameState.player.reputation / 200) * 0.1;

    if (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) {
      chance -= 0.1;
    }

    if (member.lobbyResult && member.lobbyResult.billId === bill.id) {
      if (member.lobbyResult.success || member.lobbyResult.responseType === 'yes') {
        chance += 0.25;
      } else if (member.lobbyResult.responseType === 'conditional') {
        if (member.lobbyResult.requestedProvisionId) {
          const hasProv = bill.provisionIds && bill.provisionIds.includes(member.lobbyResult.requestedProvisionId);
          chance += hasProv ? 0.30 : -0.05;
        } else if (member.lobbyResult.requestedAmendmentId !== undefined) {
          const hasAmend = bill.amendmentIds && bill.amendmentIds.includes(member.lobbyResult.requestedAmendmentId);
          chance += hasAmend ? 0.30 : -0.05;
        }
      } else if (member.lobbyResult.responseType === 'no') {
        chance -= 0.15;
      }
    }

    if (member.lobbied && member.lobbiedBillId === bill.id) chance += 0.15;

    chance -= bill.difficulty * 0.15;
    chance = clamp(chance, 0.05, 0.95);

    let stance;
    if (chance >= 0.60) stance = 'support';
    else if (chance <= 0.40) stance = 'oppose';
    else stance = 'undecided';

    results.push({ member, chance, stance });
  });

  return results;
}

function viewBillSupport(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;

  const supportData = getBillMemberSupport(bill);
  const supporters = supportData.filter(d => d.stance === 'support').sort((a,b) => b.chance - a.chance);
  const undecideds = supportData.filter(d => d.stance === 'undecided').sort((a,b) => b.chance - a.chance);
  const opposers = supportData.filter(d => d.stance === 'oppose').sort((a,b) => a.chance - b.chance);

  const total = GameState.congress.length;

  let html = `<h2>📊 Bill Support Breakdown</h2>`;
  html += `<p style="color:#3498db; font-size:1.1em; margin-bottom:4px;"><strong>${bill.name}</strong></p>`;
  html += `<p style="color:#888; font-size:0.85em; margin-bottom:12px;">Category: ${bill.category} | Difficulty: ${'⭐'.repeat(Math.ceil(bill.difficulty * 5))}</p>`;

  html += `<div style="display:flex; height:24px; border-radius:4px; overflow:hidden; margin-bottom:4px;">
    <div style="background:#2ecc71; width:${Math.round((supporters.length/total)*100)}%; display:flex; align-items:center; justify-content:center; font-size:0.7em; font-weight:bold;">${supporters.length} Yes</div>
    <div style="background:#f39c12; width:${Math.round((undecideds.length/total)*100)}%; display:flex; align-items:center; justify-content:center; font-size:0.7em; font-weight:bold;">${undecideds.length} ?</div>
    <div style="background:#e74c3c; width:${Math.round((opposers.length/total)*100)}%; display:flex; align-items:center; justify-content:center; font-size:0.7em; font-weight:bold;">${opposers.length} No</div>
  </div>`;
  html += `<p style="color:#888; font-size:0.8em; margin-bottom:4px;">✅ ${supporters.length} Support | ⚠️ ${undecideds.length} Undecided | ❌ ${opposers.length} Oppose (of ${total} total)</p>`;
  html += `<p style="margin-bottom:16px;"><button class="bill-modify-btn" onclick="closeModal(); openModifyAmendmentsModal(${bill.id})" style="font-size:0.8em; padding:4px 12px; background:#1a4a8a; color:#fff; border:1px solid #3498db; border-radius:4px; cursor:pointer;">🔧 Modify Components</button></p>`;

  function renderMemberCard(d, color) {
    const m = d.member;
    const partyTag = m.party === 'Democrat' ? 'democrat' : m.party === 'Republican' ? 'republican' : 'independent';
    let lobbyTag = '';
    if (m.lobbyResult && m.lobbyResult.billId === bill.id) {
      if (m.lobbyResult.success || m.lobbyResult.responseType === 'yes') {
        lobbyTag = ' | <span style="color:#2ecc71;">✅ Committed YES</span>';
      } else if (m.lobbyResult.responseType === 'conditional') {
        if (m.lobbyResult.requestedProvisionId) {
          lobbyTag = ' | <span style="color:#f39c12;">⚠️ Wants provision</span>';
        } else {
          lobbyTag = ` | <span style="color:#f39c12;">⚠️ Wants amend</span>`;
        }
      } else if (m.lobbyResult.responseType === 'no') {
        lobbyTag = ' | <span style="color:#e74c3c;">❌ Refused</span>';
      }
    }
    const pressured = GameState.pressureRelations[m.name] && GameState.pressureRelations[m.name] > 0;
    const pressureTag = pressured ? ' | <span style="color:#e74c3c;">⚡ Strained</span>' : '';

    return `<div class="member-card" style="border-left:3px solid ${color};">
      <div class="member-header">
        <span class="member-name">${m.name}</span>
        <span class="member-party-tag ${partyTag}">${m.party}</span>
        <span style="color:${color}; font-size:0.8em;">${Math.round(d.chance * 100)}%</span>
      </div>
      <div class="member-info">${getMemberIdeologyLabel(m.ideology)} | ${m.personality.type} | Loyalty: ${m.loyalty}%${m.lobbied && m.lobbiedBillId === bill.id ? ' | 🔔 Lobbied' : ''}${lobbyTag}${pressureTag}</div>
    </div>`;
  }

  if (supporters.length > 0) {
    html += `<h4 style="color:#2ecc71; margin:12px 0 8px 0;">✅ Likely Supporters (${supporters.length})</h4>`;
    supporters.forEach(d => { html += renderMemberCard(d, '#2ecc71'); });
  }

  if (undecideds.length > 0) {
    html += `<h4 style="color:#f39c12; margin:12px 0 8px 0;">⚠️ Undecided / Swingable (${undecideds.length})</h4>`;
    html += `<p style="color:#888; font-size:0.75em; margin-bottom:8px;">These members are on the fence — lobby them or give a speech for this bill!</p>`;
    undecideds.forEach(d => { html += renderMemberCard(d, '#f39c12'); });
  }

  if (opposers.length > 0) {
    html += `<h4 style="color:#e74c3c; margin:12px 0 8px 0;">❌ Likely Opposing (${opposers.length})</h4>`;
    opposers.slice(0, 8).forEach(d => { html += renderMemberCard(d, '#e74c3c'); });
    if (opposers.length > 8) {
      html += `<p style="color:#666; font-size:0.8em;">...and ${opposers.length - 8} more opposing members</p>`;
    }
  }

  html += '<button class="modal-close" onclick="closeModal()">Close</button>';
  showModal(html);
}

// ============================================================
// LOG
// ============================================================
function addLog(type, title, desc) {
  const entry = { type, title, desc, turn: GameState.turn };
  GameState.logEntries.push(entry);

  const logEl = document.getElementById('game-log');
  const div = document.createElement('div');
  div.className = `log-entry ${type}`;
  div.innerHTML = `
    <div class="log-title">${title}</div>
    <div class="log-desc">${desc}</div>
    <div class="log-meta">Turn ${GameState.turn}</div>
  `;
  logEl.appendChild(div);
  logEl.scrollTop = logEl.scrollHeight;
}

// ============================================================
// MODAL
// ============================================================
function showModal(html) {
  document.getElementById('modal-content').innerHTML = html;
  document.getElementById('modal-overlay').classList.add('active');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('active');
}

document.getElementById('modal-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeModal();
});

// Committee modal close on click outside
document.getElementById('committee-modal-overlay').addEventListener('click', function(e) {
  if (e.target === this) closeCommitteeModal();
});

// ============================================================
// CHAMBER VOTE ANIMATION
// ============================================================

let chamberAnimationSkip = false;
let chamberAnimationTimer = null;

function showChamberVoteAnimation(billId) {
  const bill = GameState.bills.find(b => b.id === billId);
  if (!bill) return;
  closeModal();

  // Pre-calculate all votes deterministically
  const voteResults = [];
  const amendmentBonuses = getAmendmentBonuses(bill);

  GameState.congress.forEach((member, idx) => {
    let chance = 0.5;
    if (member.party === GameState.player.party) chance += 0.35;
    else chance -= 0.25;

    let ideologyBonus = 0;
    if (member.ideology < 40) {
      ideologyBonus = amendmentBonuses.left || 0;
    } else if (member.ideology > 60) {
      ideologyBonus = amendmentBonuses.right || 0;
    } else {
      ideologyBonus = (amendmentBonuses.center || 0) + ((amendmentBonuses.left || 0) + (amendmentBonuses.right || 0)) * 0.3;
    }
    chance += ideologyBonus;

    const ideologyDiff = Math.abs(member.ideology - GameState.player.ideology);
    chance -= (ideologyDiff / 100) * 0.4;

    if (member.personality.type === 'Loyal Party Member' && member.party === GameState.player.party) chance += 0.25;
    if (member.personality.type === 'Corrupt' && member.favorWithPlayer > 30) chance += 0.25;
    if (member.personality.type === 'Principled') chance += 0.05;
    if (member.personality.type === 'Swing Voter') chance += (member.favorWithPlayer / 100) * 0.25;
    if (member.personality.type === 'Ambitious') chance += (GameState.player.influence / 300);

    chance += (GameState.player.influence / 200) * 0.15;
    chance += (GameState.player.reputation / 250) * 0.1;
    chance += (GameState.player.populationSupport || 0) / 400;

    if (GameState.pressureRelations[member.name] && GameState.pressureRelations[member.name] > 0) {
      chance -= 0.1;
    }
    if (member.lobbyResult && member.lobbyResult.success && member.lobbyResult.billId === bill.id) {
      chance += 0.30;
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'conditional' && member.lobbyResult.billId === bill.id) {
      const reqProvId = member.lobbyResult.requestedProvisionId;
      const hasProv = bill.provisionIds && bill.provisionIds.includes(reqProvId);
      chance += hasProv ? 0.35 : -0.10;
    }
    if (member.lobbyResult && member.lobbyResult.responseType === 'no' && member.lobbyResult.billId === bill.id) {
      chance -= 0.20;
    }
    if (member.lobbied && member.lobbiedBillId === bill.id) chance += 0.15;
    chance -= bill.difficulty * 0.15;
    chance = clamp(chance, 0.05, 0.95);

    const roll = Math.random();
    let vote;
    if (roll < chance) {
      vote = 'yea';
    } else if (roll < chance + 0.15) {
      vote = 'abstain';
    } else {
      vote = 'nay';
    }
    voteResults.push({ member, vote, idx });
  });

  // Build the chamber UI
  const chamberOverlay = document.getElementById('chamber-overlay');
  const chamberSeats = document.getElementById('chamber-seats');
  const chamberBillName = document.getElementById('chamber-bill-name');
  const resultEl = document.getElementById('chamber-result');

  chamberBillName.textContent = `📜 ${bill.name}`;
  resultEl.classList.add('hidden');
  document.getElementById('tally-yea-count').textContent = '0';
  document.getElementById('tally-nay-count').textContent = '0';
  document.getElementById('tally-abstain-count').textContent = '0';
  document.getElementById('tally-total-count').textContent = GameState.congress.length;

  // Sort members for seating: group by party, then by ideology within party
  const sortedMembers = [...voteResults].sort((a, b) => {
    const partyOrder = { Democrat: 0, Independent: 1, Republican: 2 };
    const partyDiff = (partyOrder[a.member.party] || 0) - (partyOrder[b.member.party] || 0);
    if (partyDiff !== 0) return partyDiff;
    return a.member.ideology - b.member.ideology;
  });

  chamberSeats.innerHTML = '';
  sortedMembers.forEach((vr, i) => {
    const seat = document.createElement('div');
    seat.className = `chamber-seat ${vr.member.party.toLowerCase()}`;
    seat.dataset.voteIdx = vr.idx;
    seat.title = `${vr.member.name} (${vr.member.party})`;
    // Add tooltip-like data
    seat.dataset.memberName = vr.member.name;
    seat.dataset.vote = vr.vote;
    chamberSeats.appendChild(seat);
  });

  chamberOverlay.classList.add('active');
  chamberAnimationSkip = false;

  // Start animation after a short delay
  setTimeout(() => {
    animateChamberVote(bill);
  }, 600);
}

function animateChamberVote(bill) {
  const seats = document.querySelectorAll('.chamber-seat');
  const seatArray = Array.from(seats);
  let currentIdx = 0;
  const batchSize = 3;
  let yeaCount = 0, nayCount = 0, abstainCount = 0;

  function processBatch() {
    if (chamberAnimationSkip || currentIdx >= seatArray.length) {
      finishChamberVote(bill);
      return;
    }

    for (let i = 0; i < batchSize && currentIdx < seatArray.length; i++, currentIdx++) {
      const seat = seatArray[currentIdx];
      const vote = seat.dataset.vote;

      if (vote === 'yea') {
        seat.classList.add('vote-yea');
        yeaCount++;
      } else if (vote === 'nay') {
        seat.classList.add('vote-nay');
        nayCount++;
      } else {
        seat.classList.add('vote-abstain');
        abstainCount++;
      }

      // Update tally
      document.getElementById('tally-yea-count').textContent = yeaCount;
      document.getElementById('tally-nay-count').textContent = nayCount;
      document.getElementById('tally-abstain-count').textContent = abstainCount;
    }

    chamberAnimationTimer = setTimeout(processBatch, 300);
  }

  processBatch();
}

function finishChamberVote(bill) {
  // Calculate totals from the seat data
  const seats = document.querySelectorAll('.chamber-seat');
  let votesFor = 0, votesAgainst = 0, abstains = 0;

  seats.forEach(seat => {
    const vote = seat.dataset.vote;
    if (vote === 'yea') votesFor++;
    else if (vote === 'nay') votesAgainst++;
    else abstains++;
  });

  const total = GameState.congress.length;
  const majority = Math.floor(total / 2) + 1;
  const passed = votesFor >= majority;

  // Update bill with results
  bill.votesFor = votesFor;
  bill.votesAgainst = votesAgainst;
  bill.abstains = abstains;
  bill.status = passed ? 'passed' : 'failed';

  // Clear lobby results
  GameState.congress.forEach(member => {
    if (member.lobbyResult && member.lobbyResult.billId === bill.id) {
      member.lobbyResult = null;
    }
  });

  // Fulfill promises
  GameState.promises.forEach(promise => {
    if (!promise.fulfilled && promise.billName === bill.name) {
      promise.fulfilled = true;
      const member = GameState.congress.find(m => m.name === promise.memberName);
      if (member) {
        member.favorWithPlayer += rand(10, 20);
        member.loyalty = clamp(member.loyalty + rand(5, 15), 0, 100);
      }
    }
  });

  // Apply game state changes
  if (passed) {
    GameState.player.billsPassed++;
    const influenceGain = rand(10, 25);
    const reputationGain = rand(8, 15);
    GameState.player.influence += influenceGain;
    GameState.player.reputation += reputationGain;
    GameState.player.approval = clamp(GameState.player.approval + rand(3, 8), 0, 100);
  } else {
    GameState.player.billsFailed++;
    const influenceLoss = rand(2, 8);
    GameState.player.influence = Math.max(0, GameState.player.influence - influenceLoss);
    GameState.player.approval = clamp(GameState.player.approval - rand(2, 5), 0, 100);
  }

  // Show result
  const resultEl = document.getElementById('chamber-result');
  const resultIcon = document.getElementById('chamber-result-icon');
  const resultText = document.getElementById('chamber-result-text');
  const resultDetail = document.getElementById('chamber-result-detail');

  resultEl.classList.remove('hidden', 'passed', 'failed');

  if (passed) {
    resultEl.classList.add('passed');
    resultIcon.textContent = '🎉';
    resultText.textContent = 'BILL PASSES!';
    const influenceGain = rand(10, 25);
    const reputationGain = rand(8, 15);
    resultDetail.innerHTML = `<span style="color:#2ecc71;">FOR: ${votesFor}</span> | <span style="color:#e74c3c;">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}<br>Influence +${influenceGain} | Reputation +${reputationGain}`;
  } else {
    resultEl.classList.add('failed');
    resultIcon.textContent = '❌';
    resultText.textContent = 'BILL FAILS';
    const influenceLoss = rand(2, 8);
    resultDetail.innerHTML = `<span style="color:#e74c3c;">FOR: ${votesFor}</span> | <span style="color:#2ecc71;">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}<br>Influence -${influenceLoss}`;
  }

  // Log the results
  if (passed) {
    addLog('success', `🎉 ${bill.name} PASSES!`,
      `<span style="color:#2ecc71">FOR: ${votesFor}</span> | <span style="color:#e74c3c">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}`);
    addLog('headline', HEADLINES[pick(HEADLINES.length)],
      `${bill.name} successfully passes the House of Representatives!`);
  } else {
    addLog('failure', `❌ ${bill.name} FAILS!`,
      `<span style="color:#e74c3c">FOR: ${votesFor}</span> | <span style="color:#2ecc71">AGAINST: ${votesAgainst}</span> | ABSTAIN: ${abstains}`);
  }

  GameState.actionsLeft = 0;
  updateUI();
  checkRank();

  // Auto-close after delay
  setTimeout(() => {
    closeChamberVote();
  }, 4000);
}

function closeChamberVote() {
  if (chamberAnimationTimer) {
    clearTimeout(chamberAnimationTimer);
    chamberAnimationTimer = null;
  }
  document.getElementById('chamber-overlay').classList.remove('active');
}

function skipChamberAnimation() {
  chamberAnimationSkip = true;
  if (chamberAnimationTimer) {
    clearTimeout(chamberAnimationTimer);
    chamberAnimationTimer = null;
  }
  // Immediately show all remaining votes
  const seats = document.querySelectorAll('.chamber-seat');
  let yeaCount = 0, nayCount = 0, abstainCount = 0;

  seats.forEach(seat => {
    const vote = seat.dataset.vote;
    if (vote === 'yea') {
      seat.classList.add('vote-yea');
      yeaCount++;
    } else if (vote === 'nay') {
      seat.classList.add('vote-nay');
      nayCount++;
    } else {
      seat.classList.add('vote-abstain');
      abstainCount++;
    }
  });

  document.getElementById('tally-yea-count').textContent = yeaCount;
  document.getElementById('tally-nay-count').textContent = nayCount;
  document.getElementById('tally-abstain-count').textContent = abstainCount;

  // Find the bill (the most recent one that hasn't been resolved yet)
  const pendingBills = GameState.bills.filter(b => b.status === 'introduced' || b.status === 'lobbying');
  const bill = pendingBills[pendingBills.length - 1];
  if (bill) {
    finishChamberVote(bill);
  }
}


// ============================================================
// INIT
// ============================================================
console.log('Congress Simulator loaded. Select your party and begin!');
