// ============================================================
// BILL TEMPLATES & AMENDMENT DATA
// ============================================================
// This file contains all the static data for bills, provisions,
// and amendments. Each bill template belongs to a category and
// contains an array of provisions (policy items or funding items).
//
// Data structure:
//   BILL_TEMPLATES = {
//     categoryName: [
//       { name, left, difficulty, provisions: [...] },
//       ...
//     ],
//     ...
//   }
//
//   AMENDMENTS = [ { id, name, desc, difficultyMod, supportMod, icon } ]

/**
 * All bill templates organized by policy category.
 *
 * Each bill has:
 *   name       - Display name
 *   left       - Ideological lean (-1.0 = far right, +1.0 = far left)
 *   difficulty - Base difficulty (0.0–1.0)
 *   provisions - Array of specific policy items in the bill
 *
 * Each provision has:
 *   id            - Unique identifier string
 *   name          - Display name
 *   desc          - Description text
 *   type          - 'policy' or 'funding'
 *   leftEffect    - How this provision shifts left-leaning support
 *   rightEffect   - How this provision shifts right-leaning support
 *   difficultyMod - How this provision changes bill difficulty
 *   (funding only) defaultAmount, minAmount, maxAmount
 */
export const BILL_TEMPLATES = {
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

// ============================================================
// AMENDMENTS (procedural modifiers applied during bill creation)
// ============================================================
// Amendments adjust bill difficulty and shift support from
// different ideological groups. Players select up to 3.
//
// Fields:
//   id            - Unique identifier
//   name          - Display name
//   desc          - Description text
//   difficultyMod - How this changes bill difficulty (+ harder, - easier)
//   supportMod    - { left, center, right } multipliers for member support
//   icon          - Emoji icon
export const AMENDMENTS = [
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

/**
 * Get a flat array of all bill templates across all categories.
 * Useful for random event generation or looking up bills by index.
 */
export function getAllBillTemplates() {
  const all = [];
  Object.values(BILL_TEMPLATES).forEach(category => {
    category.forEach(bill => all.push(bill));
  });
  return all;
}