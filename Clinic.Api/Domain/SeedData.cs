using Clinic.Api.Infrastructure;

namespace Clinic.Api.Domain;

public static class SeedData
{
    public const string DemoAdmin = "admin@carepoint.demo";
    public const string DemoDoctor = "doctor@carepoint.demo";
    public const string DemoPatient = "patient@carepoint.demo";
    public const string DemoPassword = "Demo#12345";

    /// <summary>
    /// Production: creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD (if set and no admin exists).
    /// Demo mode (SEED_DEMO=true, or any non-production environment): also loads sample clinics, doctors,
    /// patients and appointments plus demo logins. Never enable demo mode with real patient data.
    /// </summary>
    public static void Run(ClinicDbContext db, IConfiguration cfg, bool isProduction)
    {
        var demo = cfg["SEED_DEMO"] is { } v ? v.Equals("true", StringComparison.OrdinalIgnoreCase) : !isProduction;

        var adminEmail = cfg["ADMIN_EMAIL"]?.Trim().ToLowerInvariant();
        var adminPassword = cfg["ADMIN_PASSWORD"];
        if (!db.Users.Any(u => u.Role == Roles.Admin) && !string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            db.Users.Add(new User { Email = adminEmail, FullName = "Clinic Admin", Role = Roles.Admin,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(adminPassword), TermsAcceptedAt = DateTime.UtcNow });
            db.SaveChanges();
        }
        if (!demo || db.Doctors.Any()) return;

        string Hash() => BCrypt.Net.BCrypt.HashPassword(DemoPassword);
        if (!db.Users.Any(u => u.Email == DemoAdmin))
            db.Users.Add(new User { Email = DemoAdmin, FullName = "Demo Admin", Role = Roles.Admin, PasswordHash = Hash(), TermsAcceptedAt = DateTime.UtcNow });

        var clinics = new[]
        {
            new ClinicBranch { Name = "CarePoint Nasr City",   Area = "Nasr City",   Address = "Abbas El Akkad St, Nasr City, Cairo", Phone = "0221000001", Lat = 30.0444, Lng = 31.3467 },
            new ClinicBranch { Name = "CarePoint Maadi",       Area = "Maadi",       Address = "Road 9, Maadi, Cairo",                Phone = "0221000002", Lat = 29.9602, Lng = 31.2569 },
            new ClinicBranch { Name = "CarePoint Heliopolis",  Area = "Heliopolis",  Address = "Korba, Heliopolis, Cairo",            Phone = "0221000003", Lat = 30.0911, Lng = 31.3222 },
            new ClinicBranch { Name = "CarePoint Downtown",    Area = "Downtown",    Address = "Talaat Harb St, Downtown, Cairo",     Phone = "0221000004", Lat = 30.0488, Lng = 31.2385 },
            new ClinicBranch { Name = "CarePoint 6th October", Area = "6th October", Address = "Central Axis, 6th October City",    Phone = "0221000005", Lat = 29.9527, Lng = 30.9219 },
        };
        db.Clinics.AddRange(clinics);
        db.SaveChanges();

        var slots = new List<string> { "09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "12:00", "12:30", "13:00",
                                       "16:00", "16:30", "17:00", "17:30", "18:00", "18:30", "19:00" };
        var docUser = new User { Email = DemoDoctor, FullName = "Dr. Sara Ahmed", Role = Roles.Doctor, PasswordHash = Hash(), TermsAcceptedAt = DateTime.UtcNow };
        var doctors = new[]
        {
            new Doctor { User = docUser, ClinicId = clinics[0].Id, Name = "Dr. Sara Ahmed",    Specialty = "Cardiology",        AvatarColor = "#6c5ce7", YearsExperience = 12, Rating = 4.9, ConsultationFee = 400, AvailableSlots = slots, Bio = "Consultant cardiologist, heart failure and preventive cardiology." },
            new Doctor { ClinicId = clinics[0].Id, Name = "Dr. Omar Hassan",   Specialty = "Dermatology",       AvatarColor = "#00b894", YearsExperience = 8,  Rating = 4.7, ConsultationFee = 300, AvailableSlots = slots, Bio = "Skin, hair and nail conditions, acne and allergy." },
            new Doctor { ClinicId = clinics[1].Id, Name = "Dr. Mona Khaled",   Specialty = "Pediatrics",        AvatarColor = "#e17055", YearsExperience = 10, Rating = 4.8, ConsultationFee = 350, AvailableSlots = slots, Bio = "Child health, vaccination and growth follow-up." },
            new Doctor { ClinicId = clinics[2].Id, Name = "Dr. Youssef Nader", Specialty = "Orthopedics",       AvatarColor = "#0984e3", YearsExperience = 15, Rating = 4.6, ConsultationFee = 450, AvailableSlots = slots, Bio = "Joint, spine and sports injuries." },
            new Doctor { ClinicId = clinics[1].Id, Name = "Dr. Laila Samir",   Specialty = "Neurology",         AvatarColor = "#d63031", YearsExperience = 14, Rating = 4.9, ConsultationFee = 500, AvailableSlots = slots, Bio = "Headache, epilepsy and nerve disorders." },
            new Doctor { ClinicId = clinics[3].Id, Name = "Dr. Karim Fathy",   Specialty = "Dentistry",         AvatarColor = "#fdcb6e", YearsExperience = 6,  Rating = 4.5, ConsultationFee = 250, AvailableSlots = slots, Bio = "General and cosmetic dentistry." },
            new Doctor { ClinicId = clinics[4].Id, Name = "Dr. Hany Adel",     Specialty = "Ophthalmology",     AvatarColor = "#5f8df7", YearsExperience = 9,  Rating = 4.7, ConsultationFee = 350, AvailableSlots = slots, Bio = "Eye exams, cataract and retina care." },
            new Doctor { ClinicId = clinics[2].Id, Name = "Dr. Dina Shawky",   Specialty = "Internal Medicine", AvatarColor = "#a55eea", YearsExperience = 11, Rating = 4.8, ConsultationFee = 380, AvailableSlots = slots, Bio = "Diabetes, hypertension and general adult medicine." },
        };
        db.Doctors.AddRange(doctors);

        var patientUser = new User { Email = DemoPatient, FullName = "Demo Patient", Phone = "01000000000", Role = Roles.Patient, PasswordHash = Hash(), TermsAcceptedAt = DateTime.UtcNow };
        var demoPatient = new Patient { User = patientUser, FullName = "Demo Patient", Phone = "01000000000", Age = 30, Gender = "Male" };
        var others = new[]
        {
            new Patient { FullName = "Ahmed Mostafa", Phone = "01000000001", Age = 34, Gender = "Male" },
            new Patient { FullName = "Heba Mahmoud",  Phone = "01000000002", Age = 28, Gender = "Female" },
            new Patient { FullName = "Tarek Adel",    Phone = "01000000003", Age = 45, Gender = "Male" },
            new Patient { FullName = "Nour El-Din",   Phone = "01000000004", Age = 22, Gender = "Female" },
            new Patient { FullName = "Salma Hosny",   Phone = "01000000005", Age = 31, Gender = "Female" },
        };
        db.Patients.AddRange(others);
        db.Patients.Add(demoPatient);
        db.SaveChanges();

        var today = Helpers.TodayCairo();
        var rng = new Random(42);
        var reasons = new[] { "Check-up", "Follow-up", "Consultation", "Headache", "Skin rash", "Back pain", "Fever" };
        var used = new HashSet<(int, DateOnly, string)>();
        var appts = new List<Appointment>();
        void Add(Doctor d, Patient p, DateOnly date, string slot, string reason, AppointmentStatus st)
        {
            if (!used.Add((d.Id, date, slot))) return;
            appts.Add(new Appointment { DoctorId = d.Id, PatientId = p.Id, Date = date, TimeSlot = slot, Reason = reason, Status = st,
                Fee = d.ConsultationFee, CreatedAt = DateTime.UtcNow.AddDays((date.DayNumber - today.DayNumber) - 1),
                DoctorNotes = st == AppointmentStatus.Completed ? "Examined, advice given, follow-up if symptoms persist." : "" });
        }
        for (int day = -20; day <= 6; day++)
        {
            var date = today.AddDays(day);
            int count = rng.Next(2, 7);
            for (int i = 0; i < count; i++)
            {
                var d = doctors[rng.Next(doctors.Length)];
                if (!d.WorkingDays.Contains((int)date.DayOfWeek)) continue;
                var p = others[rng.Next(others.Length)];
                var st = day < 0 ? AppointmentStatus.Completed : day > 0 ? AppointmentStatus.Upcoming
                    : (rng.Next(2) == 0 ? AppointmentStatus.Completed : AppointmentStatus.Upcoming);
                Add(d, p, date, slots[rng.Next(slots.Count)], reasons[rng.Next(reasons.Length)], st);
            }
        }
        // A few for the demo patient so the patient view is not empty.
        Add(doctors[0], demoPatient, today.AddDays(-9), "10:00", "Check-up", AppointmentStatus.Completed);
        Add(doctors[1], demoPatient, today.AddDays(3), "17:00", "Skin rash", AppointmentStatus.Upcoming);
        Add(doctors[0], demoPatient, today.AddDays(5), "11:30", "Follow-up", AppointmentStatus.Upcoming);
        db.Appointments.AddRange(appts);
        db.SaveChanges();
    }
}
