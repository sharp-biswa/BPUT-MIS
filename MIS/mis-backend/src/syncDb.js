require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./config/drizzle');
const { sql } = require('drizzle-orm');

async function sync() {
  try {
    console.log('Synchronizing PostgreSQL tables for BPUT MIS...');

    // 1. Users table & columns
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'Sub Admin',
        status VARCHAR(50) DEFAULT 'Pending',
        department VARCHAR(100),
        "reviewedBy" INTEGER,
        "reviewedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Ensure columns exist if table was previously created
    const userCols = [
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS role VARCHAR(50) DEFAULT 'Sub Admin'`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Pending'`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS department VARCHAR(100)`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50)`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS "reviewedBy" INTEGER`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP WITH TIME ZONE`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()`,
    ];
    for (const q of userCols) {
      await db.execute(sql.raw(q));
    }

    // 2. Companies table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS companies (
        id SERIAL PRIMARY KEY,
        "companyName" VARCHAR(255) NOT NULL,
        "companyEmail" VARCHAR(255) NOT NULL,
        "contactPerson" VARCHAR(255) NOT NULL,
        phone VARCHAR(50),
        website VARCHAR(255),
        industry VARCHAR(100),
        address TEXT,
        requirements TEXT,
        "additionalMessage" TEXT,
        status VARCHAR(50) DEFAULT 'Pending',
        "reviewedBy" INTEGER,
        "reviewedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 3. Audit logs table
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS audit_logs (
        id SERIAL PRIMARY KEY,
        "userId" INTEGER,
        "userName" VARCHAR(255),
        role VARCHAR(50),
        action VARCHAR(100) NOT NULL,
        "targetType" VARCHAR(50) NOT NULL,
        "targetId" VARCHAR(100),
        description TEXT,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 4. Internships table columns
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS internships (
        id SERIAL PRIMARY KEY,
        company VARCHAR(255) NOT NULL,
        "studentName" VARCHAR(255),
        "regNo" VARCHAR(50),
        "companyId" INTEGER,
        role VARCHAR(255),
        department VARCHAR(100),
        branch VARCHAR(50),
        description TEXT,
        eligibility TEXT,
        qualification VARCHAR(100),
        skills TEXT,
        duration VARCHAR(100),
        stipend DOUBLE PRECISION DEFAULT 0,
        "stipendText" VARCHAR(100),
        location VARCHAR(255),
        "workMode" VARCHAR(50) DEFAULT 'On-site',
        "startDate" DATE,
        "endDate" DATE,
        "applicationDeadline" DATE,
        "contactInfo" TEXT,
        type VARCHAR(50) DEFAULT 'Paid',
        status VARCHAR(50) DEFAULT 'Active',
        mentor VARCHAR(255),
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    const internCols = [
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "companyId" INTEGER`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS role VARCHAR(255)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS department VARCHAR(100)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS branch VARCHAR(50)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS description TEXT`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS eligibility TEXT`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS qualification VARCHAR(100)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS skills TEXT`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS duration VARCHAR(100)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS stipend DOUBLE PRECISION DEFAULT 0`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "stipendText" VARCHAR(100)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS location VARCHAR(255)`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "workMode" VARCHAR(50) DEFAULT 'On-site'`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "startDate" DATE`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "endDate" DATE`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "applicationDeadline" DATE`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS "contactInfo" TEXT`,
      `ALTER TABLE internships ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active'`,
      `ALTER TABLE internships ALTER COLUMN "studentName" DROP NOT NULL`,
      `ALTER TABLE internships ALTER COLUMN "regNo" DROP NOT NULL`,
    ];
    for (const q of internCols) {
      try {
        await db.execute(sql.raw(q));
      } catch (e) {
        // column alter safe ignore
      }
    }

    // 5. Drives table columns
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS drives (
        id SERIAL PRIMARY KEY,
        company VARCHAR(255) NOT NULL,
        "companyId" INTEGER,
        "jobTitle" VARCHAR(255),
        description TEXT,
        eligibility TEXT,
        qualification VARCHAR(100),
        branch VARCHAR(255),
        "eligibleBranches" VARCHAR(255),
        skills TEXT,
        experience VARCHAR(100),
        ctc DOUBLE PRECISION,
        "salaryPackage" VARCHAR(100),
        location VARCHAR(255),
        "workMode" VARCHAR(50) DEFAULT 'On-Campus',
        mode VARCHAR(50) DEFAULT 'On-Campus',
        openings INTEGER,
        "driveDate" DATE,
        "applicationDeadline" DATE,
        "contactInfo" TEXT,
        "minCgpa" DOUBLE PRECISION,
        notes TEXT,
        status VARCHAR(50) DEFAULT 'Active',
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    const driveCols = [
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "companyId" INTEGER`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "jobTitle" VARCHAR(255)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS description TEXT`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS eligibility TEXT`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS qualification VARCHAR(100)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS branch VARCHAR(255)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS skills TEXT`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS experience VARCHAR(100)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "salaryPackage" VARCHAR(100)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS location VARCHAR(255)`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "workMode" VARCHAR(50) DEFAULT 'On-Campus'`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS openings INTEGER`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "applicationDeadline" DATE`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS "contactInfo" TEXT`,
      `ALTER TABLE drives ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'Active'`,
    ];
    for (const q of driveCols) {
      await db.execute(sql.raw(q));
    }

    // 5b. Internship Drives table (Official campus internship drives posted by Placement Officer)
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS internship_drives (
        id SERIAL PRIMARY KEY,
        company VARCHAR(255) NOT NULL,
        "companyId" INTEGER,
        role VARCHAR(255) NOT NULL,
        department VARCHAR(255),
        "eligibleBranches" VARCHAR(255),
        description TEXT,
        eligibility TEXT,
        qualification VARCHAR(100),
        skills TEXT,
        duration VARCHAR(100) DEFAULT '8 Weeks',
        stipend DOUBLE PRECISION DEFAULT 0,
        "stipendText" VARCHAR(100),
        location VARCHAR(255) DEFAULT 'Odisha',
        "workMode" VARCHAR(50) DEFAULT 'On-site',
        "startDate" DATE,
        "endDate" DATE,
        "applicationDeadline" DATE,
        "contactInfo" TEXT,
        type VARCHAR(50) DEFAULT 'Paid',
        status VARCHAR(50) DEFAULT 'Active',
        "postedBy" INTEGER,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // 5c. Internship Applications table (Candidate applications with 2-tier HoD -> Placement Officer review)
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS internship_applications (
        id SERIAL PRIMARY KEY,
        "driveId" INTEGER NOT NULL,
        "studentId" INTEGER,
        "regNo" VARCHAR(50) NOT NULL,
        "studentName" VARCHAR(255) NOT NULL,
        department VARCHAR(50),
        batch INTEGER,
        cgpa DOUBLE PRECISION,
        backlogs INTEGER DEFAULT 0,
        email VARCHAR(255),
        phone VARCHAR(50),
        "studentRemarks" TEXT,
        status VARCHAR(50) DEFAULT 'Pending HoD Approval',
        "hodStatus" VARCHAR(50) DEFAULT 'Pending',
        "hodRemarks" TEXT,
        "hodActionBy" VARCHAR(255),
        "hodActionAt" TIMESTAMP WITH TIME ZONE,
        "placementStatus" VARCHAR(50) DEFAULT 'Pending',
        "placementRemarks" TEXT,
        "placementActionBy" VARCHAR(255),
        "placementActionAt" TIMESTAMP WITH TIME ZONE,
        "signedByOfficer" VARCHAR(255),
        "approvalRefNo" VARCHAR(100),
        "enrolledInTracker" VARCHAR(10) DEFAULT 'No',
        "trackerInternshipId" INTEGER,
        "createdAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        "updatedAt" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    // Seed default campus internship drives if table is empty
    const checkDrives = await db.execute(sql`SELECT count(*) as count FROM internship_drives`);
    if (parseInt(checkDrives.rows[0]?.count || 0) === 0) {
      await db.execute(sql`
        INSERT INTO internship_drives (company, role, department, "eligibleBranches", description, eligibility, stipend, "stipendText", duration, location, "workMode", type, status, "applicationDeadline")
        VALUES 
        ('Tata Steel Technical Services', 'Industrial Automation & IoT Research Intern', 'CSE, ECE, EE', 'CSE, ECE, EE', 'High-impact industrial research fellowship on smart manufacturing, SCADA systems, and predictive equipment telemetry at Jamshedpur / Kalinganagar unit.', 'B.Tech 6th/8th Semester with Min 7.0 CGPA, No active backlogs', 22000, '₹22,000 / month', '8 Weeks', 'Kalinganagar, Odisha', 'On-site', 'Paid', 'Active', CURRENT_DATE + INTERVAL '45 days'),
        ('National Aluminium Company (NALCO)', 'Process Automation & Control Systems Intern', 'EE, ME', 'EE, ME', 'Core plant industrial training in smelter control systems, energy audit metrics, and substation management sanctioned under BPUT MoU.', 'B.Tech Electrical & Mechanical engineering with Min 6.5 CGPA', 15000, '₹15,000 / month', '6 Weeks', 'Damanjodi / Angul, Odisha', 'On-site', 'Paid', 'Active', CURRENT_DATE + INTERVAL '30 days'),
        ('Odisha Power Transmission Corp (OPTCL)', 'Power Grid Telemetry & SCADA Trainee', 'EE, ECE', 'EE, ECE', 'Hands-on operational training in state grid substation transmission grids, remote relay protection, and digital monitoring systems.', 'B.Tech EE & ECE students with Min 6.8 CGPA', 18000, '₹18,000 / month', '8 Weeks', 'Bhubaneswar, Odisha', 'Hybrid', 'Paid', 'Active', CURRENT_DATE + INTERVAL '25 days'),
        ('Cognizant Technology Solutions', 'GenAI & Cloud Platform Engineering Intern', 'CSE, ECE', 'CSE, ECE', 'Immersion internship working on enterprise AI workflow orchestration, cloud native serverless pipelines, and modern DevOps tools.', 'B.Tech CSE/ECE pre-final/final year with Min 7.5 CGPA', 25000, '₹25,000 / month', '12 Weeks', 'Bhubaneswar, Odisha', 'On-site', 'Paid', 'Active', CURRENT_DATE + INTERVAL '35 days');
      `);
      console.log('Seeded initial official campus Internship Drives.');
    }

    // 6. Messages table columns
    const msgCols = [
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "senderId" INTEGER`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "senderName" VARCHAR(255)`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "senderRole" VARCHAR(50)`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS recipients TEXT`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "reviewedBy" INTEGER`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP WITH TIME ZONE`,
      `ALTER TABLE messages ADD COLUMN IF NOT EXISTS "rejectionReason" TEXT`,
    ];
    for (const q of msgCols) {
      await db.execute(sql.raw(q));
    }

    // 6b. Students table columns (academicYear, researchPaper, whatsappOptIn, rich schema)
    const studentCols = [
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "academicYear" INTEGER DEFAULT 4`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "researchPaper" BOOLEAN DEFAULT FALSE`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "whatsappOptIn" BOOLEAN DEFAULT TRUE`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "pathway" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "gender" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "category" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "fatherName" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "bputPercentage" DOUBLE PRECISION`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem1Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem2Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem3Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem4Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem5Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem6Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem7Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem8Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem9Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "sem10Sgpa" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "graduationDate" VARCHAR(50)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "educationPathway" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "aictePgScholarship" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "activeBacklogs" INTEGER DEFAULT 0`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "historicalBacklogs" INTEGER DEFAULT 0`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "degreeStatus" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "placementRiskStatus" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "ctcTier" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "baseFixedPay" DOUBLE PRECISION`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "offerLetterReleased" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "hostOrganisation" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "facultyEvaluator" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "mentor" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "specialization" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "gateQualified" VARCHAR(100)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "certifications" TEXT`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "internshipsCompleted" INTEGER DEFAULT 0`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "thesisTopic" TEXT`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "researchPublication" VARCHAR(255)`,
      `ALTER TABLE students ADD COLUMN IF NOT EXISTS "remarks" TEXT`,
    ];
    for (const q of studentCols) {
      await db.execute(sql.raw(q));
    }

    // 7. Seed Main Admin user if not present & ensure phone is set
    const checkAdmin = await db.execute(sql`SELECT * FROM users WHERE email = 'admin@mis.com' LIMIT 1`);
    if (checkAdmin.rows.length === 0) {
      const hashed = await bcrypt.hash('Admin@123', 12);
      await db.execute(sql`
        INSERT INTO users (name, email, password, role, status, department, phone)
        VALUES ('System Administrator', 'admin@mis.com', ${hashed}, 'Main Admin', 'Approved', 'Directorate of T&P', '+919876543210')
      `);
      console.log('Seeded Main Admin: admin@mis.com / Admin@123 / +919876543210');
    } else {
      // Ensure role, status and phone are set
      await db.execute(sql`
        UPDATE users 
        SET role = 'Main Admin', 
            status = 'Approved',
            phone = COALESCE(phone, '+919876543210') 
        WHERE email = 'admin@mis.com'
      `);
      console.log('Verified Main Admin: admin@mis.com (Approved, Phone configured).');
    }

    // Ensure Sub-Admin has phone set as well
    await db.execute(sql`
      UPDATE users 
      SET phone = COALESCE(phone, '+919876543211') 
      WHERE email = 'subadmin@mis.com'
    `);

    // 8. Brochures table & seed initial brochure
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS brochures (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL DEFAULT 'CUPGS, BPUT, Odisha - Institutional Placement Brochure',
        file_name VARCHAR(255) NOT NULL,
        file_path TEXT NOT NULL,
        file_size BIGINT NOT NULL,
        academic_year VARCHAR(50) DEFAULT '2026-2027',
        description TEXT DEFAULT 'Official institutional placement brochure for CUPGS BPUT Rourkela.',
        is_active BOOLEAN DEFAULT TRUE,
        uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `);

    const checkBrochure = await db.execute(sql`SELECT * FROM brochures WHERE is_active = TRUE LIMIT 1`);
    if (checkBrochure.rows.length === 0) {
      await db.execute(sql`
        INSERT INTO brochures (title, file_name, file_path, file_size, academic_year, description, is_active)
        VALUES (
          'CUPGS, BPUT, Odisha - Institutional Placement Brochure',
          'CUPGS_Placement_Brochure.pdf',
          '/uploads/brochures/CUPGS_Placement_Brochure.pdf',
          34576509,
          '2026-2027',
          'Official institutional placement brochure for CUPGS BPUT Rourkela.',
          TRUE
        );
      `);
      console.log('Seeded initial placement brochure: CUPGS_Placement_Brochure.pdf (34.5 MB)');
    }

    console.log('Database sync successfully completed!');
    process.exit(0);
  } catch (err) {
    console.error('Database sync failed:', err);
    process.exit(1);
  }
}

sync();
