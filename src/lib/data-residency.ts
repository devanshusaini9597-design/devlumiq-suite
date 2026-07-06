/**
 * Data Residency Configuration - Multi-Region Support
 * Allows tenants to choose where their data is stored for compliance
 */

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type DataRegion = 
  | 'eu-west'      // Europe (Frankfurt)
  | 'eu-north'     // Europe (Stockholm)
  | 'us-east'      // United States (Virginia)
  | 'us-west'      // United States (Oregon)
  | 'ap-southeast' // Asia Pacific (Singapore)
  | 'ap-northeast' // Asia Pacific (Tokyo)
  | 'me-south';    // Middle East (Bahrain)

export interface RegionConfig {
  id: DataRegion;
  name: string;
  location: string;
  country: string;
  gdprCompliant: boolean;
  soc2Compliant: boolean;
  hipaaCompliant: boolean;
  database: {
    host: string;
    port: number;
    ssl: boolean;
  };
  storage: {
    provider: 's3' | 'gcs' | 'azure' | 'r2';
    bucket: string;
    endpoint?: string;
  };
  cdn?: {
    domain: string;
  };
  available: boolean;
  latencyMs?: number;
}

export interface TenantDataConfig {
  tenantId: string;
  primaryRegion: DataRegion;
  backupRegion?: DataRegion;
  dataTypes: {
    pii: DataRegion;        // Personal Identifiable Information
    financial: DataRegion;  // Financial/billing data
    documents: DataRegion;  // Uploaded documents
    analytics: DataRegion;  // Analytics and logs
  };
  retentionPolicy: {
    activeDays: number;     // Keep active data for N days
    archiveDays: number;    // Keep in archive for N days
    deletionPolicy: 'hard' | 'soft';
  };
  encryptionConfig: {
    atRest: boolean;
    inTransit: boolean;
    keyManagement: 'platform' | 'customer' | 'byok';
    customerKeyId?: string;
  };
  complianceFlags: {
    gdprSubject: boolean;
    ccpaSubject: boolean;
    hipaaSubject: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

// ─────────────────────────────────────────────────────────────────────────────
// Region Configurations
// ─────────────────────────────────────────────────────────────────────────────

export const REGIONS: Record<DataRegion, RegionConfig> = {
  'eu-west': {
    id: 'eu-west',
    name: 'Europe (Frankfurt)',
    location: 'Frankfurt, Germany',
    country: 'DE',
    gdprCompliant: true,
    soc2Compliant: true,
    hipaaCompliant: true,
    database: { host: 'db-eu-west.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-eu-west' },
    cdn: { domain: 'cdn-eu.devlumiq.com' },
    available: true,
  },
  'eu-north': {
    id: 'eu-north',
    name: 'Europe (Stockholm)',
    location: 'Stockholm, Sweden',
    country: 'SE',
    gdprCompliant: true,
    soc2Compliant: true,
    hipaaCompliant: false,
    database: { host: 'db-eu-north.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-eu-north' },
    available: true,
  },
  'us-east': {
    id: 'us-east',
    name: 'United States (Virginia)',
    location: 'Virginia, USA',
    country: 'US',
    gdprCompliant: false,
    soc2Compliant: true,
    hipaaCompliant: true,
    database: { host: 'db-us-east.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-us-east' },
    cdn: { domain: 'cdn-us.devlumiq.com' },
    available: true,
  },
  'us-west': {
    id: 'us-west',
    name: 'United States (Oregon)',
    location: 'Oregon, USA',
    country: 'US',
    gdprCompliant: false,
    soc2Compliant: true,
    hipaaCompliant: true,
    database: { host: 'db-us-west.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-us-west' },
    available: true,
  },
  'ap-southeast': {
    id: 'ap-southeast',
    name: 'Asia Pacific (Singapore)',
    location: 'Singapore',
    country: 'SG',
    gdprCompliant: false,
    soc2Compliant: true,
    hipaaCompliant: false,
    database: { host: 'db-ap-southeast.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-ap-southeast' },
    available: true,
  },
  'ap-northeast': {
    id: 'ap-northeast',
    name: 'Asia Pacific (Tokyo)',
    location: 'Tokyo, Japan',
    country: 'JP',
    gdprCompliant: false,
    soc2Compliant: true,
    hipaaCompliant: false,
    database: { host: 'db-ap-northeast.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-ap-northeast' },
    available: false, // Coming soon
  },
  'me-south': {
    id: 'me-south',
    name: 'Middle East (Bahrain)',
    location: 'Bahrain',
    country: 'BH',
    gdprCompliant: false,
    soc2Compliant: false,
    hipaaCompliant: false,
    database: { host: 'db-me-south.devlumiq.com', port: 5432, ssl: true },
    storage: { provider: 's3', bucket: 'devlumiq-me-south' },
    available: false, // Coming soon
  },
};

// ─────────────────────────────────────────────────────────────────────────────
// Data Residency Manager
// ─────────────────────────────────────────────────────────────────────────────

export class DataResidencyManager {
  private tenantConfigs: Map<string, TenantDataConfig> = new Map();

  /**
   * Get available regions for a compliance requirement
   */
  getAvailableRegions(opts?: {
    gdprRequired?: boolean;
    hipaaRequired?: boolean;
    soc2Required?: boolean;
  }): RegionConfig[] {
    let regions = Object.values(REGIONS).filter(r => r.available);

    if (opts?.gdprRequired) {
      regions = regions.filter(r => r.gdprCompliant);
    }
    if (opts?.hipaaRequired) {
      regions = regions.filter(r => r.hipaaCompliant);
    }
    if (opts?.soc2Required) {
      regions = regions.filter(r => r.soc2Compliant);
    }

    return regions;
  }

  /**
   * Get recommended region based on user location
   */
  getRecommendedRegion(countryCode: string): DataRegion {
    // EU countries
    const euCountries = ['DE', 'FR', 'IT', 'ES', 'NL', 'BE', 'AT', 'SE', 'PL', 'DK', 'FI', 'IE', 'PT', 'GR', 'CZ', 'RO', 'HU', 'SK', 'BG', 'HR', 'SI', 'LT', 'LV', 'EE', 'CY', 'LU', 'MT', 'MK', 'AL', 'RS', 'BA', 'ME', 'XK'];
    
    // Balkans (including Macedonia) - default to EU
    const balkans = ['MK', 'AL', 'RS', 'BA', 'ME', 'XK', 'BG', 'RO', 'HR', 'SI'];

    if (euCountries.includes(countryCode) || balkans.includes(countryCode)) {
      return 'eu-west';
    }

    // US
    if (countryCode === 'US' || countryCode === 'CA') {
      return 'us-east';
    }

    // Asia Pacific
    const apacCountries = ['JP', 'KR', 'AU', 'NZ', 'SG', 'MY', 'ID', 'TH', 'VN', 'PH', 'IN'];
    if (apacCountries.includes(countryCode)) {
      return 'ap-southeast';
    }

    // Middle East
    const meCountries = ['AE', 'SA', 'QA', 'KW', 'BH', 'OM', 'IL', 'JO', 'LB'];
    if (meCountries.includes(countryCode)) {
      return 'eu-west'; // Fallback to EU since ME region not yet available
    }

    // Default
    return 'eu-west';
  }

  /**
   * Configure data residency for a tenant
   */
  async configureTenant(opts: {
    tenantId: string;
    primaryRegion: DataRegion;
    backupRegion?: DataRegion;
    complianceRequirements?: {
      gdpr?: boolean;
      ccpa?: boolean;
      hipaa?: boolean;
    };
    retentionDays?: number;
    encryption?: 'platform' | 'customer' | 'byok';
    customerKeyId?: string;
  }): Promise<TenantDataConfig> {
    const region = REGIONS[opts.primaryRegion];
    if (!region || !region.available) {
      throw new Error(`Region ${opts.primaryRegion} is not available`);
    }

    // Validate compliance requirements
    if (opts.complianceRequirements?.gdpr && !region.gdprCompliant) {
      throw new Error(`Region ${opts.primaryRegion} is not GDPR compliant`);
    }
    if (opts.complianceRequirements?.hipaa && !region.hipaaCompliant) {
      throw new Error(`Region ${opts.primaryRegion} is not HIPAA compliant`);
    }

    const config: TenantDataConfig = {
      tenantId: opts.tenantId,
      primaryRegion: opts.primaryRegion,
      backupRegion: opts.backupRegion,
      dataTypes: {
        pii: opts.primaryRegion,
        financial: opts.primaryRegion,
        documents: opts.primaryRegion,
        analytics: opts.primaryRegion,
      },
      retentionPolicy: {
        activeDays: opts.retentionDays || 365,
        archiveDays: opts.retentionDays ? opts.retentionDays * 2 : 730,
        deletionPolicy: 'soft',
      },
      encryptionConfig: {
        atRest: true,
        inTransit: true,
        keyManagement: opts.encryption || 'platform',
        customerKeyId: opts.customerKeyId,
      },
      complianceFlags: {
        gdprSubject: opts.complianceRequirements?.gdpr || false,
        ccpaSubject: opts.complianceRequirements?.ccpa || false,
        hipaaSubject: opts.complianceRequirements?.hipaa || false,
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    this.tenantConfigs.set(opts.tenantId, config);
    return config;
  }

  /**
   * Get tenant data configuration
   */
  getTenantConfig(tenantId: string): TenantDataConfig | undefined {
    return this.tenantConfigs.get(tenantId);
  }

  /**
   * Get database connection string for a tenant
   */
  getDatabaseUrl(tenantId: string): string {
    const config = this.tenantConfigs.get(tenantId);
    if (!config) {
      // Default region
      return process.env.DATABASE_URL || '';
    }

    const region = REGIONS[config.primaryRegion];
    // In production, this would construct the actual connection string
    // For now, return the environment variable with region prefix
    return process.env[`DATABASE_URL_${config.primaryRegion.toUpperCase().replace('-', '_')}`] || 
           process.env.DATABASE_URL || '';
  }

  /**
   * Get storage configuration for a tenant
   */
  getStorageConfig(tenantId: string): RegionConfig['storage'] & { region: DataRegion } {
    const config = this.tenantConfigs.get(tenantId);
    const region = config?.primaryRegion || 'eu-west';
    return {
      ...REGIONS[region].storage,
      region,
    };
  }

  /**
   * Check if data transfer between regions is allowed
   */
  isTransferAllowed(sourceRegion: DataRegion, targetRegion: DataRegion, dataType: 'pii' | 'financial' | 'documents' | 'analytics'): boolean {
    const source = REGIONS[sourceRegion];
    const target = REGIONS[targetRegion];

    // GDPR: Can't transfer PII from GDPR region to non-GDPR region
    if (source.gdprCompliant && !target.gdprCompliant && (dataType === 'pii' || dataType === 'financial')) {
      return false;
    }

    return true;
  }

  /**
   * Get data location report for compliance
   */
  getDataLocationReport(tenantId: string): {
    tenant: string;
    primaryRegion: RegionConfig;
    dataLocations: Record<string, RegionConfig>;
    complianceStatus: {
      gdpr: 'compliant' | 'non-compliant' | 'not-applicable';
      hipaa: 'compliant' | 'non-compliant' | 'not-applicable';
      soc2: 'compliant' | 'non-compliant' | 'not-applicable';
    };
  } | null {
    const config = this.tenantConfigs.get(tenantId);
    if (!config) return null;

    const primaryRegion = REGIONS[config.primaryRegion];
    const dataLocations: Record<string, RegionConfig> = {
      pii: REGIONS[config.dataTypes.pii],
      financial: REGIONS[config.dataTypes.financial],
      documents: REGIONS[config.dataTypes.documents],
      analytics: REGIONS[config.dataTypes.analytics],
    };

    return {
      tenant: tenantId,
      primaryRegion,
      dataLocations,
      complianceStatus: {
        gdpr: config.complianceFlags.gdprSubject 
          ? (primaryRegion.gdprCompliant ? 'compliant' : 'non-compliant')
          : 'not-applicable',
        hipaa: config.complianceFlags.hipaaSubject
          ? (primaryRegion.hipaaCompliant ? 'compliant' : 'non-compliant')
          : 'not-applicable',
        soc2: primaryRegion.soc2Compliant ? 'compliant' : 'non-compliant',
      },
    };
  }
}

export default DataResidencyManager;
