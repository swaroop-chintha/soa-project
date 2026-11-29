-- Migration V2: Policy Cover Images & Attribution Metadata
CREATE TABLE IF NOT EXISTS policy_images (
    id BIGSERIAL PRIMARY KEY,
    policy_id BIGINT NOT NULL UNIQUE REFERENCES policies(id) ON DELETE CASCADE,
    openverse_id VARCHAR(100),
    image_url TEXT NOT NULL,
    thumbnail_url TEXT,
    title VARCHAR(255),
    creator VARCHAR(150),
    creator_url TEXT,
    source_url TEXT,
    license VARCHAR(50),
    license_version VARCHAR(20),
    license_url TEXT,
    provider VARCHAR(50),
    attribution TEXT,
    selected_by VARCHAR(100),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_policy_images_policy_id ON policy_images(policy_id);

-- Seed initial Openverse cover images for existing seed policies
INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, 'd55ff092-afca-4bef-a590-955c4e7ada2a',
       'https://live.staticflickr.com/3171/2565086827_282392d7c7_b.jpg',
       'https://api.openverse.org/v1/images/d55ff092-afca-4bef-a590-955c4e7ada2a/thumb/',
       'Family & Home Protection Architecture',
       'seier+seier', 'https://www.flickr.com/photos/seier',
       'https://www.flickr.com/photos/3171/2565086827',
       'by', '2.0', 'https://creativecommons.org/licenses/by/2.0/', 'flickr',
       '"Family & Home Protection Architecture" by seier+seier is licensed under CC BY 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2026-AUTO-001'
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, 'b4016f2b-3318-4e21-a5a4-a02a4ea7d7e4',
       'https://live.staticflickr.com/3063/2943206552_3dac415200_b.jpg',
       'https://api.openverse.org/v1/images/b4016f2b-3318-4e21-a5a4-a02a4ea7d7e4/thumb/',
       'Healthcare Clinic Consultation',
       'oneVillage Initiative', 'https://www.flickr.com/photos/onevillage',
       'https://www.flickr.com/photos/3063/2943206552',
       'by-sa', '2.0', 'https://creativecommons.org/licenses/by-sa/2.0/', 'flickr',
       '"Healthcare Clinic Consultation" by oneVillage Initiative is licensed under CC BY-SA 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2026-HEALTH-002'
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, '07b62568-9e04-4aa8-b8ab-921be5b50644',
       'https://live.staticflickr.com/8510/8500232641_d2d9b1fabc_b.jpg',
       'https://api.openverse.org/v1/images/07b62568-9e04-4aa8-b8ab-921be5b50644/thumb/',
       'Modern Residential Property',
       'Kevin_Morris', 'https://www.flickr.com/photos/kevin_morris',
       'https://www.flickr.com/photos/8510/8500232641',
       'by-nc', '2.0', 'https://creativecommons.org/licenses/by-nc/2.0/', 'flickr',
       '"Modern Residential Property" by Kevin_Morris is licensed under CC BY-NC 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2026-HOME-003'
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, '582e8576-0e29-40d7-be85-df079e9cfeea',
       'https://live.staticflickr.com/3663/3516541568_dae086df7c_b.jpg',
       'https://api.openverse.org/v1/images/582e8576-0e29-40d7-be85-df079e9cfeea/thumb/',
       'Global Voyager Travel',
       'fdecomite', 'https://www.flickr.com/photos/fdecomite',
       'https://www.flickr.com/photos/3663/3516541568',
       'by', '2.0', 'https://creativecommons.org/licenses/by/2.0/', 'flickr',
       '"Global Voyager Travel" by fdecomite is licensed under CC BY 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2026-TRAVEL-004'
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, '9ab08f95-d5a9-4b14-befc-9fd60b849a01',
       'https://live.staticflickr.com/736/21030046892_eceace3dea_b.jpg',
       'https://api.openverse.org/v1/images/9ab08f95-d5a9-4b14-befc-9fd60b849a01/thumb/',
       'Family Parents and Children',
       'BC Gov Photos', 'https://www.flickr.com/photos/bcgovphotos',
       'https://www.flickr.com/photos/736/21030046892',
       'by-nc-nd', '2.0', 'https://creativecommons.org/licenses/by-nc-nd/2.0/', 'flickr',
       '"Family Parents and Children" by BC Gov Photos is licensed under CC BY-NC-ND 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2026-LIFE-005'
ON CONFLICT (policy_id) DO NOTHING;

INSERT INTO policy_images (policy_id, openverse_id, image_url, thumbnail_url, title, creator, creator_url, source_url, license, license_version, license_url, provider, attribution, selected_by)
SELECT id, 'a6f1098d-d189-4f80-b8af-f8388118f109',
       'https://live.staticflickr.com/3030/2659113442_cfa4cb84b0.jpg',
       'https://api.openverse.org/v1/images/a6f1098d-d189-4f80-b8af-f8388118f109/thumb/',
       'Automobile Roadway Transit',
       'World Bank Photo Collection', 'https://www.flickr.com/photos/worldbank',
       'https://www.flickr.com/photos/3030/2659113442',
       'by-nc-nd', '2.0', 'https://creativecommons.org/licenses/by-nc-nd/2.0/', 'flickr',
       '"Automobile Roadway Transit" by World Bank Photo Collection is licensed under CC BY-NC-ND 2.0.', 'system_seed'
FROM policies WHERE policy_number = 'POL-2025-EXPIRED-006'
ON CONFLICT (policy_id) DO NOTHING;
