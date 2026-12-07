-- ==============================================================================
-- ZAIL REGATTA MANAGEMENT - OPTIONAL DEMO / SEED DATA
-- ==============================================================================
-- Run this script ONLY if you want to populate your database with demo regattas
-- for testing. DO NOT run this in a production environment.
-- ==============================================================================

-- 1. DEMO REGATTAS (League, One-Design Fleet, Yardstick Handicap)
INSERT INTO regattas (
    id, name, type, boat_class, location, address, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_opens_at, registration_deadline, status, uses_tracking,
    scoring_system, discard_rule, entry_fee_eur, total_races_planned, allow_protests,
    course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'Sailing League 2026 - Act 1 Hamburg',
    'league',
    'J/70 (Club Pool)',
    'Lake Alster, Hamburg (NRV)',
    'Schöne Aussicht 37, 22085 Hamburg',
    'user-nrv',
    'Max Mustermann',
    'Norddeutscher Regatta Verein',
    '1234',
    '2026-08-21',
    '2026-08-23',
    '2026-07-01T00:00:00Z',
    '2026-08-15T23:59:59Z',
    'live',
    false,
    'league',
    '{"enabled": false, "racesForFirstDiscard": 99999, "racesForSecondDiscard": 99999}'::jsonb,
    350.00,
    NULL,
    true,
    'windward_leeward',
    0.60,
    2,
    'gate',
    '{
      "activeRaceNumber": 1,
      "activeFlightNumber": 1,
      "activeFlightId": "flight-hsl-1",
      "activeClassName": "J/70 (Club Pool)",
      "totalRacesPlanned": 16,
      "totalFlightsPlanned": 16,
      "windSpeedKnots": 14,
      "windDirectionDegrees": 45,
      "windUpdatedAt": "2026-08-21T10:15:00Z",
      "statusNote": "Flight 1 Race 1 on the water",
      "courseConfigured": true,
      "classes": [{"name": "J/70 (Club Pool)", "entryFeeEur": 350, "crewSize": 4}],
      "liveRacesByClass": {"J/70 (Club Pool)": {"raceNumber": 1, "flightId": "flight-hsl-1"}}
    }'::jsonb,
    'Act 1 of the Sailing League on Lake Alster hosted by NRV. Club teams compete across 16 planned flights on matched J/70 one-design keelboats.',
    '{"lat": 53.5683, "lon": 10.0035, "zoom": 16}'::jsonb,
    18,
    6
) ON CONFLICT (id) DO NOTHING;

INSERT INTO regattas (
    id, name, type, boat_class, location, address, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_opens_at, registration_deadline, status, uses_tracking,
    scoring_system, discard_rule, entry_fee_eur, total_races_planned, allow_protests,
    course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'b2222222-2222-2222-2222-222222222222',
    'Kiel Week 2026 - ILCA 7 International Cup',
    'fleet',
    'ILCA 7',
    'Kiel-Schilksee, Baltic Sea (KYC)',
    'Soling 22, 24159 Kiel',
    'user-kyc',
    'Sarah Becker',
    'Kieler Yacht-Club',
    '1234',
    '2026-08-27',
    '2026-08-30',
    '2026-07-01T00:00:00Z',
    '2026-08-20T23:59:59Z',
    'live',
    false,
    'low-point',
    '{"enabled": true, "racesForFirstDiscard": 4, "racesForSecondDiscard": 8}'::jsonb,
    120.00,
    8,
    true,
    'windward_leeward',
    1.00,
    2,
    'single',
    '{
      "activeRaceNumber": 2,
      "activeFlightId": "race-kw-2",
      "activeClassName": "ILCA 7",
      "totalRacesPlanned": 8,
      "windSpeedKnots": 16,
      "windDirectionDegrees": 70,
      "windUpdatedAt": "2026-08-28T11:30:00Z",
      "statusNote": "Race 2 on the water",
      "courseConfigured": true,
      "classes": [
        {
          "name": "ILCA 7",
          "entryFeeEur": 120,
          "crewSize": 1,
          "totalRacesPlanned": 8,
          "discardRule": {"enabled": true, "racesForFirstDiscard": 4, "racesForSecondDiscard": 8},
          "courseSettings": {"courseType": "windward_leeward", "courseLengthNm": 1.0, "laps": 2, "gateType": "single"}
        }
      ],
      "liveRacesByClass": {"ILCA 7": {"raceNumber": 2, "flightId": "race-kw-2"}}
    }'::jsonb,
    'Kiel Week Olympic classes regatta for ILCA 7 with an international fleet of single-handed sailors.',
    '{"lat": 54.4285, "lon": 10.1705, "zoom": 14}'::jsonb,
    20,
    20
) ON CONFLICT (id) DO NOTHING;

INSERT INTO regattas (
    id, name, type, boat_class, location, address, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_opens_at, registration_deadline, status, uses_tracking,
    scoring_system, discard_rule, entry_fee_eur, total_races_planned, allow_protests,
    course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'c3333333-3333-3333-3333-333333333333',
    'Chiemsee Blue Ribbon 2026',
    'yardstick',
    'Yardstick Open',
    'Chiemsee, Bavaria (CYC)',
    'Seestraße 108, 83209 Prien am Chiemsee',
    'user-cyc',
    'Florian Huber',
    'Chiemsee Yacht-Club',
    '1234',
    '2026-09-05',
    '2026-09-06',
    '2026-07-15T00:00:00Z',
    '2026-08-31T23:59:59Z',
    'upcoming',
    false,
    'yardstick',
    '{"enabled": false, "racesForFirstDiscard": 99999, "racesForSecondDiscard": 99999}'::jsonb,
    45.00,
    3,
    true,
    'triangle',
    2.50,
    1,
    'single',
    '{
      "activeRaceNumber": 0,
      "activeClassName": "Yardstick Open",
      "totalRacesPlanned": 3,
      "windSpeedKnots": 8,
      "windDirectionDegrees": 90,
      "windUpdatedAt": "2026-09-04T17:00:00Z",
      "statusNote": "First warning signal tomorrow at 10:00",
      "courseConfigured": true,
      "classes": [
        {
          "name": "Yardstick Open",
          "entryFeeEur": 45,
          "crewSize": 2,
          "totalRacesPlanned": 3,
          "courseSettings": {"courseType": "triangle", "courseLengthNm": 2.5, "laps": 1, "gateType": "single"}
        }
      ]
    }'::jsonb,
    'Traditional Yardstick handicap distance and triangle race across Lake Chiemsee open to all keelboat and dinghy classes.',
    '{"lat": 47.8631, "lon": 12.3995, "zoom": 13}'::jsonb,
    30,
    30
) ON CONFLICT (id) DO NOTHING;

-- 2. SAMPLE REGISTRATIONS (with Protest PINs, Contacts, Emergency Contacts & Check-In Status)

-- 2a. Sailing League Teams (6 Clubs)
INSERT INTO registrations (
    id, regatta_id, team_name, skipper_name, club, club_short, sail_number, boat_class,
    check_in_status, contact_email, contact_phone, competitor_pin, contact_info, crew_members, color_hex
) VALUES
    (
        'team-hsl-1', 'a1111111-1111-1111-1111-111111111111',
        'NRV Hamburg', 'Tobias Schadewaldt', 'Norddeutscher Regatta Verein', 'NRV', NULL, 'J/70 (Club Pool)',
        'checked_in', 'league@nrv.de', '+49 170 2100001', '1001',
        '{"note":"Checked in at race office","emergencyContactName":"Anna Schadewaldt","emergencyContactPhone":"+49 170 9100001","competitorPin":"1001"}',
        '["Florian Haufe","Klaas Hoepcke","Malte Paesler"]'::jsonb, '#0284c7'
    ),
    (
        'team-hsl-2', 'a1111111-1111-1111-1111-111111111111',
        'VSaW Berlin', 'Julian Stueckl', 'Verein Seglerhaus am Wannsee', 'VSaW', NULL, 'J/70 (Club Pool)',
        'checked_in', 'team@vsaw.de', '+49 170 2100002', '1002',
        '{"note":"Team equipment verified","emergencyContactName":"Katrin Stueckl","emergencyContactPhone":"+49 170 9100002","competitorPin":"1002"}',
        '["Lukas Mueller","Tim Becker","Felix Hahn"]'::jsonb, '#059669'
    ),
    (
        'team-hsl-3', 'a1111111-1111-1111-1111-111111111111',
        'BYC Starnberg', 'Julian Autenrieth', 'Bayerischer Yacht-Club', 'BYC', NULL, 'J/70 (Club Pool)',
        'checked_in', 'liga@byc.de', '+49 170 2100003', '1003',
        '{"note":"","emergencyContactName":"Martin Autenrieth","emergencyContactPhone":"+49 170 9100003","competitorPin":"1003"}',
        '["Christoph Mueller","Simon Fietz","Moritz Fricke"]'::jsonb, '#dc2626'
    ),
    (
        'team-hsl-4', 'a1111111-1111-1111-1111-111111111111',
        'KYC Kiel', 'Jonas Vogt', 'Kieler Yacht-Club', 'KYC', NULL, 'J/70 (Club Pool)',
        'checked_in', 'liga@kyc.de', '+49 170 2100004', '1004',
        '{"note":"","emergencyContactName":"Laura Vogt","emergencyContactPhone":"+49 170 9100004","competitorPin":"1004"}',
        '["Jens Steinborn","Max Kleinsorg","Carlotta Cruesemann"]'::jsonb, '#d97706'
    ),
    (
        'team-hsl-5', 'a1111111-1111-1111-1111-111111111111',
        'MSC Hamburg', 'Magnus Simon', 'Muehlenberger Segel-Club', 'MSC', NULL, 'J/70 (Club Pool)',
        'paid', 'bundesliga@msc.de', '+49 170 2100005', '1005',
        '{"note":"Arriving Friday evening","emergencyContactName":"Sabine Simon","emergencyContactPhone":"+49 170 9100005","competitorPin":"1005"}',
        '["Till Krueger","Jonas Lyssewski","Tim Fietz"]'::jsonb, '#7c3aed'
    ),
    (
        'team-hsl-6', 'a1111111-1111-1111-1111-111111111111',
        'WYC Friedrichshafen', 'Dennis Mehlig', 'Wuerttembergischer Yacht-Club', 'WYC', NULL, 'J/70 (Club Pool)',
        'checked_in', 'team@wyc.de', '+49 170 2100006', '1006',
        '{"note":"","emergencyContactName":"Petra Mehlig","emergencyContactPhone":"+49 170 9100006","competitorPin":"1006"}',
        '["Yannick Hafner","Lukas Ammon","Marvin Frisch"]'::jsonb, '#ea580c'
    )
ON CONFLICT (id) DO NOTHING;

-- 2b. Kiel Week ILCA 7 Sailors
INSERT INTO registrations (
    id, regatta_id, team_name, skipper_name, club, club_short, sail_number, boat_class,
    check_in_status, contact_email, contact_phone, competitor_pin, contact_info, crew_members, color_hex
) VALUES
    (
        'team-kw-1', 'b2222222-2222-2222-2222-222222222222',
        'Philipp Buhl', 'Philipp Buhl', 'Segelclub Alpsee-Immenstadt', 'SCAI', 'GER 218940', 'ILCA 7',
        'checked_in', 'philipp.buhl@example.com', '+49 171 3100001', '1111',
        '{"note":"Measurement sticker verified","emergencyContactName":"Thomas Buhl","emergencyContactPhone":"+49 171 8100001","competitorPin":"1111"}',
        '[]'::jsonb, '#0284c7'
    ),
    (
        'team-kw-2', 'b2222222-2222-2222-2222-222222222222',
        'Niko Heilmann', 'Niko Heilmann', 'Norddeutscher Regatta Verein', 'NRV', 'GER 219100', 'ILCA 7',
        'checked_in', 'niko.heilmann@example.com', '+49 171 3100002', '2222',
        '{"note":"Coach boat RIB-04 on site","emergencyContactName":"Elena Heilmann","emergencyContactPhone":"+49 171 8100002","competitorPin":"2222"}',
        '[]'::jsonb, '#059669'
    ),
    (
        'team-kw-3', 'b2222222-2222-2222-2222-222222222222',
        'Julia Buesselberg', 'Julia Buesselberg', 'Verein Seglerhaus am Wannsee', 'VSaW', 'GER 220455', 'ILCA 7',
        'checked_in', 'julia.b@example.com', '+49 171 3100003', '3333',
        '{"note":"","emergencyContactName":"Martin Buesselberg","emergencyContactPhone":"+49 171 8100003","competitorPin":"3333"}',
        '[]'::jsonb, '#dc2626'
    ),
    (
        'team-kw-4', 'b2222222-2222-2222-2222-222222222222',
        'Gauthier Verhulst', 'Gauthier Verhulst', 'Club Nautique de Pully', 'CNP', 'SUI 213901', 'ILCA 7',
        'checked_in', 'gauthier@example.ch', '+41 79 3100004', '4444',
        '{"note":"International entry","emergencyContactName":"Claire Verhulst","emergencyContactPhone":"+41 79 8100004","competitorPin":"4444"}',
        '[]'::jsonb, '#d97706'
    ),
    (
        'team-kw-5', 'b2222222-2222-2222-2222-222222222222',
        'Justus Schoen', 'Justus Schoen', 'Kieler Yacht-Club', 'KYC', 'GER 216789', 'ILCA 7',
        'paid', 'justus.schoen@example.com', '+49 171 3100005', '5555',
        '{"note":"Check-in pending at race office","emergencyContactName":"Heike Schoen","emergencyContactPhone":"+49 171 8100005","competitorPin":"5555"}',
        '[]'::jsonb, '#7c3aed'
    )
ON CONFLICT (id) DO NOTHING;

-- 2c. Chiemsee Yardstick Boats
INSERT INTO registrations (
    id, regatta_id, team_name, skipper_name, club, club_short, sail_number, boat_class, yardstick,
    check_in_status, contact_email, contact_phone, competitor_pin, contact_info, crew_members, color_hex
) VALUES
    (
        'team-ys-1', 'c3333333-3333-3333-3333-333333333333',
        'Bavaria Express', 'Stefan Boehm', 'Chiemsee Yacht-Club', 'CYC', 'GER 412', 'Yardstick Open', 93,
        'checked_in', 'stefan.boehm@example.com', '+49 172 4100001', '7101',
        '{"note":"J/70 Yardstick 93","emergencyContactName":"Lisa Boehm","emergencyContactPhone":"+49 172 9100001","competitorPin":"7101"}',
        '["Anna Berger","Markus Graf"]'::jsonb, '#0284c7'
    ),
    (
        'team-ys-2', 'c3333333-3333-3333-3333-333333333333',
        'Alpenwind', 'Martin Leitner', 'Herrschinger Segelclub', 'HSC', 'GER 1188', 'Yardstick Open', 102,
        'paid', 'martin.leitner@example.com', '+49 172 4100002', '7102',
        '{"note":"H-Boot Yardstick 102","emergencyContactName":"Sophie Leitner","emergencyContactPhone":"+49 172 9100002","competitorPin":"7102"}',
        '["Paul Weber"]'::jsonb, '#059669'
    ),
    (
        'team-ys-3', 'c3333333-3333-3333-3333-333333333333',
        'Nordstern', 'Clara Fischer', 'Bayerischer Yacht-Club', 'BYC', 'GER 745', 'Yardstick Open', 114,
        'registered', 'clara.fischer@example.com', '+49 172 4100003', '7103',
        '{"note":"Folkboat Yardstick 114","emergencyContactName":"Jan Fischer","emergencyContactPhone":"+49 172 9100003","competitorPin":"7103"}',
        '["Jonas Richter"]'::jsonb, '#d97706'
    )
ON CONFLICT (id) DO NOTHING;

-- 3. SAMPLE RACES / FLIGHTS

-- 3a. League Flight 1
INSERT INTO league_flights (id, regatta_id, flight_number, race_number, boat_class, status, wind_speed_knots, wind_direction_degrees, mappings)
VALUES
    ('flight-hsl-1', 'a1111111-1111-1111-1111-111111111111', 1, 1, 'J/70 (Club Pool)', 'running', 14, 45, '[
        {"boatNumber": 1, "teamId": "team-hsl-1", "teamName": "NRV Hamburg", "clubShort": "NRV"},
        {"boatNumber": 2, "teamId": "team-hsl-2", "teamName": "VSaW Berlin", "clubShort": "VSaW"},
        {"boatNumber": 3, "teamId": "team-hsl-3", "teamName": "BYC Starnberg", "clubShort": "BYC"},
        {"boatNumber": 4, "teamId": "team-hsl-4", "teamName": "KYC Kiel", "clubShort": "KYC"},
        {"boatNumber": 5, "teamId": "team-hsl-5", "teamName": "MSC Hamburg", "clubShort": "MSC"},
        {"boatNumber": 6, "teamId": "team-hsl-6", "teamName": "WYC Friedrichshafen", "clubShort": "WYC"}
    ]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 3b. Kiel Week Races 1-3
INSERT INTO league_flights (id, regatta_id, flight_number, race_number, boat_class, status, wind_speed_knots, wind_direction_degrees, mappings)
VALUES
    ('race-kw-1', 'b2222222-2222-2222-2222-222222222222', 1, 1, 'ILCA 7', 'finished', 14, 65, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Buesselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schoen", "clubShort": "KYC"}
    ]'::jsonb),
    ('race-kw-2', 'b2222222-2222-2222-2222-222222222222', 1, 2, 'ILCA 7', 'running', 16, 70, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Buesselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schoen", "clubShort": "KYC"}
    ]'::jsonb),
    ('race-kw-3', 'b2222222-2222-2222-2222-222222222222', 1, 3, 'ILCA 7', 'pending', 15, 65, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Buesselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schoen", "clubShort": "KYC"}
    ]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 3c. Chiemsee Yardstick Races 1-3
INSERT INTO league_flights (id, regatta_id, flight_number, race_number, boat_class, status, wind_speed_knots, wind_direction_degrees, mappings)
VALUES
    ('race-ys-1', 'c3333333-3333-3333-3333-333333333333', 1, 1, 'Yardstick Open', 'pending', 8, 90, '[
        {"boatNumber": 1, "teamId": "team-ys-1", "teamName": "Bavaria Express", "clubShort": "CYC"},
        {"boatNumber": 2, "teamId": "team-ys-2", "teamName": "Alpenwind", "clubShort": "HSC"},
        {"boatNumber": 3, "teamId": "team-ys-3", "teamName": "Nordstern", "clubShort": "BYC"}
    ]'::jsonb),
    ('race-ys-2', 'c3333333-3333-3333-3333-333333333333', 1, 2, 'Yardstick Open', 'pending', 8, 90, '[
        {"boatNumber": 1, "teamId": "team-ys-1", "teamName": "Bavaria Express", "clubShort": "CYC"},
        {"boatNumber": 2, "teamId": "team-ys-2", "teamName": "Alpenwind", "clubShort": "HSC"},
        {"boatNumber": 3, "teamId": "team-ys-3", "teamName": "Nordstern", "clubShort": "BYC"}
    ]'::jsonb),
    ('race-ys-3', 'c3333333-3333-3333-3333-333333333333', 1, 3, 'Yardstick Open', 'pending', 8, 90, '[
        {"boatNumber": 1, "teamId": "team-ys-1", "teamName": "Bavaria Express", "clubShort": "CYC"},
        {"boatNumber": 2, "teamId": "team-ys-2", "teamName": "Alpenwind", "clubShort": "HSC"},
        {"boatNumber": 3, "teamId": "team-ys-3", "teamName": "Nordstern", "clubShort": "BYC"}
    ]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- 4. SAMPLE RESULTS (Kiel Week Race 1)
INSERT INTO race_results (id, race_id, regatta_id, team_id, finish_position, points, status)
VALUES
    ('res-kw-1-1', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-1', 1, 1.0, 'OK'),
    ('res-kw-1-2', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-2', 2, 2.0, 'OK'),
    ('res-kw-1-3', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-3', 3, 3.0, 'OK'),
    ('res-kw-1-4', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-4', 4, 4.0, 'OK'),
    ('res-kw-1-5', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-5', 5, 5.0, 'OK')
ON CONFLICT (id) DO NOTHING;

-- 5. SAMPLE PROTEST ENTRY (Kiel Week Race 1)
INSERT INTO protest_entries (
    id, regatta_id, race_number, flight_id, flight_number,
    initiator_team_id, initiator_team_name, initiator_sail_no,
    protested_team_id, protested_team_name, protested_sail_no,
    rule_violated, incident_time, description, witnesses,
    hearing_time, hearing_location, status
) VALUES (
    'prot-kw-1', 'b2222222-2222-2222-2222-222222222222', 1, 'race-kw-1', 1,
    'team-kw-2', 'Niko Heilmann', 'GER 219100',
    'team-kw-4', 'Gauthier Verhulst', 'SUI 213901',
    'Rule 18.2(b) (Giving Mark-Room)', 'Windward Mark, 11:42',
    'Port/starboard approach at the windward mark; leeward boat overlapped inside before the zone and was not given sufficient room to round.',
    'GER 220455',
    '16:30', 'Jury Room 1 (Race Office)', 'scheduled'
) ON CONFLICT (id) DO NOTHING;

-- 6. SAMPLE NOTICE BOARD DOCUMENTS (English)
INSERT INTO regatta_documents (id, regatta_id, title, category, file_url, file_type, file_size_kb)
VALUES
    ('doc-hsl-nor', 'a1111111-1111-1111-1111-111111111111', 'Notice of Race (NoR) - Sailing League Act 1', 'NOR', 'https://example.com/league-nor.pdf', 'application/pdf', 410),
    ('doc-kw-nor', 'b2222222-2222-2222-2222-222222222222', 'Notice of Race (NoR) - Kiel Week ILCA 7', 'NOR', 'https://example.com/nor.pdf', 'application/pdf', 380),
    ('doc-kw-si', 'b2222222-2222-2222-2222-222222222222', 'Sailing Instructions (SI) - Kiel Week ILCA 7', 'SI', 'https://example.com/si.pdf', 'application/pdf', 540),
    ('doc-ys-nor', 'c3333333-3333-3333-3333-333333333333', 'Notice of Race (NoR) - Chiemsee Blue Ribbon', 'NOR', 'https://example.com/chiemsee-nor.pdf', 'application/pdf', 295)
ON CONFLICT (id) DO NOTHING;
