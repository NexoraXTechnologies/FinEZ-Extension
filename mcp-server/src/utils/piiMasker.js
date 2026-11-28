/**
 * Masks sensitive PII fields (mobile, email, bank details, credentials, addresses)
 * recursively before data is exposed to AI models or MCP clients.
 */
const SENSITIVE_KEY_REGEX =
  /(^pan$|pan(no|number|card)|aadhaar|aadhar|email|phone|mobile|bankaccount|accountnumber|ifsc|address|dateofbirth|dob|owneruser|createdby|modifiedby|submittedby|approvedby|rejectedby)/i;

export function maskSensitiveData(value) {
  if (Array.isArray(value)) {
    return value.map(maskSensitiveData);
  }

  if (value && typeof value === "object") {
    const result = {};

    for (const [key, item] of Object.entries(value)) {
      if (SENSITIVE_KEY_REGEX.test(key)) {
        result[key] = item == null ? item : "****MASKED****";
      } else {
        result[key] = maskSensitiveData(item);
      }
    }

    return result;
  }

  return value;
}

