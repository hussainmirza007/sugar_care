const str = (v) => (v == null ? "" : String(v));

export function emptyFields() {
  return {
    report_date: "",
    mill_name: "",
    bilty_no: "",
    vehicle_no: "",
    bags: "",
    fake: { name: "", cnic: "", mobile: "" },
    real: { name: "", cnic: "", mobile: "", city: "" },
  };
}

// Takes the server's extracted fields and fills every key, using "" for missing ones
export function fromServer(f) {
  return {
    report_date: str(f.report_date),
    mill_name: str(f.mill_name),
    bilty_no: str(f.bilty_no),
    vehicle_no: str(f.vehicle_no),
    bags: str(f.bags),
    fake: { name: str(f.fake?.name), cnic: str(f.fake?.cnic), mobile: str(f.fake?.mobile) },
    real: {
      name: str(f.real?.name),
      cnic: str(f.real?.cnic),
      mobile: str(f.real?.mobile),
      city: str(f.real?.city),
    },
  };
}

const digits = (s) => s.replace(/\D/g, "");

// Returns an error message, or "" when everything is fine
export function validate(f) {
  if (f.bags && !/^\d+$/.test(f.bags.trim())) return "Bags must be a number.";
  if (f.fake.cnic && digits(f.fake.cnic).length !== 13) return "Fake buyer CNIC must have 13 digits.";
  if (f.real.cnic && digits(f.real.cnic).length !== 13) return "Real buyer CNIC must have 13 digits.";
  if (f.fake.mobile && digits(f.fake.mobile).length !== 11) return "Fake buyer mobile must have 11 digits.";
  if (f.real.mobile && digits(f.real.mobile).length !== 11) return "Real buyer mobile must have 11 digits.";
  return "";
}
