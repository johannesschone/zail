-- ==============================================================================
-- ZAIL REGATTA MANAGEMENT - OPTIONAL DEMO / SEED DATA
-- ==============================================================================
-- Run this script ONLY if you want to populate your database with demo regattas
-- for testing. DO NOT run this in a production environment.
-- ==============================================================================

INSERT INTO regattas (
    id, name, type, boat_class, location, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_deadline, status, uses_tracking,
    scoring_system, entry_fee_eur, allow_protests, course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'German Sailing League 2026 - Act 1 Hamburg',
    'league',
    'J/70 (Club Pool)',
    'Lake Alster, Hamburg (NRV)',
    'user-nrv',
    'Max Mustermann',
    'Norddeutscher Regatta Verein',
    '1234',
    '2026-08-21',
    '2026-08-23',
    '2026-08-15T23:59:59Z',
    'live',
    true,
    'league',
    350.00,
    true,
    'windward_leeward',
    0.60,
    2,
    'gate',
    '{"activeRaceNumber": 1, "activeFlightNumber": 1, "totalRacesPlanned": 45, "windSpeedKnots": 14, "windDirectionDegrees": 45, "statusNote": "Flight 1 läuft", "courseType": "Windward-Leeward with Gate", "courseLengthNm": 0.6, "laps": 2}'::jsonb,
    'Act 1 of the German Sailing League on Lake Alster hosted by NRV. 18 top clubs compete in 15 flights on matched J/70 one-design keelboats.',
    '{"lat": 53.5683, "lon": 10.0035, "zoom": 16}'::jsonb,
    18,
    6
) ON CONFLICT (id) DO NOTHING;

INSERT INTO regattas (
    id, name, type, boat_class, location, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_deadline, status, uses_tracking,
    scoring_system, entry_fee_eur, allow_protests, course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'b2222222-2222-2222-2222-222222222222',
    'Kieler Woche 2026 - ILCA 7 International Cup',
    'fleet',
    'ILCA 7 (Laser Standard)',
    'Kiel-Schilksee, Baltic Sea (KYC)',
    'user-kyc',
    'Sarah Becker',
    'Kieler Yacht-Club',
    '1234',
    '2026-08-27',
    '2026-08-30',
    '2026-08-20T23:59:59Z',
    'live',
    true,
    'low-point',
    120.00,
    true,
    'windward_leeward',
    1.00,
    2,
    'single',
    '{"activeRaceNumber": 2, "totalRacesPlanned": 8, "windSpeedKnots": 16, "windDirectionDegrees": 70, "statusNote": "Rennen 2 läuft", "courseType": "Upwind-Downwind", "courseLengthNm": 1.0, "laps": 2}'::jsonb,
    'Kieler Woche Olympic classes regatta for ILCA 7 with international fleet of 40+ sailors.',
    '{"lat": 54.4285, "lon": 10.1705, "zoom": 14}'::jsonb,
    20,
    20
) ON CONFLICT (id) DO NOTHING;

INSERT INTO regattas (
    id, name, type, boat_class, location, organizer_id, organizer_name, organizer_club,
    access_pin, start_date, end_date, registration_deadline, status, uses_tracking,
    scoring_system, entry_fee_eur, allow_protests, course_type, course_length_nm, laps, gate_type,
    current_race_info, description, coordinates, fleet_size, boats_per_race
) VALUES (
    'c3333333-3333-3333-3333-333333333333',
    'Blaues Band vom Chiemsee 2026',
    'yardstick',
    'Yardstick Open',
    'Chiemsee, Bavaria (CYC)',
    'user-cyc',
    'Florian Huber',
    'Chiemsee Yacht-Club',
    '1234',
    '2026-09-05',
    '2026-09-06',
    '2026-08-31T23:59:59Z',
    'upcoming',
    true,
    'yardstick',
    45.00,
    true,
    'triangle',
    2.50,
    1,
    'single',
    '{"activeRaceNumber": 0, "totalRacesPlanned": 3, "windSpeedKnots": 8, "windDirectionDegrees": 90, "statusNote": "Start morgen um 10:00 Uhr"}'::jsonb,
    'Traditionelle Yardstick-Langstrecke und Dreieckskurs über den Chiemsee für alle Bootsklassen.',
    '{"lat": 47.8631, "lon": 12.3995, "zoom": 13}'::jsonb,
    30,
    30
) ON CONFLICT (id) DO NOTHING;

-- Seed sample registrations for Kieler Woche
INSERT INTO registrations (id, regatta_id, team_name, skipper_name, club, club_short, sail_number, boat_class, check_in_status, color_hex)
VALUES
    ('team-kw-1', 'b2222222-2222-2222-2222-222222222222', 'Philipp Buhl', 'Philipp Buhl', 'Segelclub Alpsee-Immenstadt', 'SCAI', 'GER 218940', 'ILCA 7', 'checked_in', '#0284c7'),
    ('team-kw-2', 'b2222222-2222-2222-2222-222222222222', 'Niko Heilmann', 'Niko Heilmann', 'Norddeutscher Regatta Verein', 'NRV', 'GER 219100', 'ILCA 7', 'checked_in', '#059669'),
    ('team-kw-3', 'b2222222-2222-2222-2222-222222222222', 'Julia Büsselberg', 'Julia Büsselberg', 'Verein Seglerhaus am Wannsee', 'VSaW', 'GER 220455', 'ILCA 7', 'checked_in', '#dc2626'),
    ('team-kw-4', 'b2222222-2222-2222-2222-222222222222', 'Gauthier Verhulst', 'Gauthier Verhulst', 'Club Nautique de Pully', 'CNP', 'SUI 213901', 'ILCA 7', 'checked_in', '#d97706'),
    ('team-kw-5', 'b2222222-2222-2222-2222-222222222222', 'Justus Schön', 'Justus Schön', 'Kieler Yacht-Club', 'KYC', 'GER 216789', 'ILCA 7', 'paid', '#7c3aed')
ON CONFLICT (id) DO NOTHING;

-- Seed sample races for Kieler Woche
INSERT INTO league_flights (id, regatta_id, flight_number, race_number, status, wind_speed_knots, wind_direction_degrees, mappings)
VALUES
    ('race-kw-1', 'b2222222-2222-2222-2222-222222222222', 1, 1, 'finished', 14, 65, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Büsselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schön", "clubShort": "KYC"}
    ]'::jsonb),
    ('race-kw-2', 'b2222222-2222-2222-2222-222222222222', 1, 2, 'running', 16, 70, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Büsselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schön", "clubShort": "KYC"}
    ]'::jsonb),
    ('race-kw-3', 'b2222222-2222-2222-2222-222222222222', 1, 3, 'pending', 15, 65, '[
        {"boatNumber": 1, "teamId": "team-kw-1", "teamName": "Philipp Buhl", "clubShort": "SCAI"},
        {"boatNumber": 2, "teamId": "team-kw-2", "teamName": "Niko Heilmann", "clubShort": "NRV"},
        {"boatNumber": 3, "teamId": "team-kw-3", "teamName": "Julia Büsselberg", "clubShort": "VSaW"},
        {"boatNumber": 4, "teamId": "team-kw-4", "teamName": "Gauthier Verhulst", "clubShort": "CNP"},
        {"boatNumber": 5, "teamId": "team-kw-5", "teamName": "Justus Schön", "clubShort": "KYC"}
    ]'::jsonb)
ON CONFLICT (id) DO NOTHING;

-- Seed results for Race 1
INSERT INTO race_results (id, race_id, regatta_id, team_id, finish_position, points, status)
VALUES
    ('res-kw-1-1', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-1', 1, 1.0, 'OK'),
    ('res-kw-1-2', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-2', 2, 2.0, 'OK'),
    ('res-kw-1-3', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-3', 3, 3.0, 'OK'),
    ('res-kw-1-4', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-4', 4, 4.0, 'OK'),
    ('res-kw-1-5', 'race-kw-1', 'b2222222-2222-2222-2222-222222222222', 'team-kw-5', 5, 5.0, 'OK')
ON CONFLICT (id) DO NOTHING;

-- Seed Notice Board document
INSERT INTO regatta_documents (id, regatta_id, title, category, file_url, file_type, file_size_kb)
VALUES
    ('doc-kw-nor', 'b2222222-2222-2222-2222-222222222222', 'Ausschreibung (Notice of Race - NoR)', 'NOR', 'https://example.com/nor.pdf', 'application/pdf', 380),
    ('doc-kw-si', 'b2222222-2222-2222-2222-222222222222', 'Segelanweisungen (Sailing Instructions - SI)', 'SI', 'https://example.com/si.pdf', 'application/pdf', 540)
ON CONFLICT (id) DO NOTHING;
