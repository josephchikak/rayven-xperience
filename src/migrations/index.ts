import * as migration_20261125_124643_initial_payload_schema from './20261125_124643_initial_payload_schema';
import * as migration_20261125_135313_editor_default from './20261125_135313_editor_default';
import * as migration_20261125_160000_occurrence_city_evidence from './20261125_160000_occurrence_city_evidence';
import * as migration_20261126_123756_agent_api_key from './20261126_123756_agent_api_key';
import * as migration_20261127_114417_abuja_flyer_url from './20261127_114417_abuja_flyer_url'

export const migrations = [
  {
    up: migration_20261125_124643_initial_payload_schema.up,
    down: migration_20261125_124643_initial_payload_schema.down,
    name: '20261125_124643_initial_payload_schema',
  },
  {
    up: migration_20261125_135313_editor_default.up,
    down: migration_20261125_135313_editor_default.down,
    name: '20261125_135313_editor_default',
  },
  {
    up: migration_20261125_160000_occurrence_city_evidence.up,
    down: migration_20261125_160000_occurrence_city_evidence.down,
    name: '20261125_160000_occurrence_city_evidence',
  },
  {
    up: migration_20261126_123756_agent_api_key.up,
    down: migration_20261126_123756_agent_api_key.down,
    name: '20261126_123756_agent_api_key'
  },
  {
    up: migration_20261127_114417_abuja_flyer_url.up,
    down: migration_20261127_114417_abuja_flyer_url.down,
    name: '20261127_114417_abuja_flyer_url'
  },
];
