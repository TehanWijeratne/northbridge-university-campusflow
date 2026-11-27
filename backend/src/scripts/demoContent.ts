/**
 * Demo content for Northbridge University (fictional): facilities, upcoming events and news.
 * Used by `npm run populate` (scripts/populate.ts). Everything here is invented for demonstration.
 *
 * Images are Unsplash photos (free to use under the Unsplash licence), each chosen to match its
 * subject. The populate script copies them into Cloudinary when Cloudinary is configured.
 */

import type { FACILITY_CATEGORIES, NEWS_CATEGORIES } from '../config/constants';

export interface DemoFacility {
  code: string; name: string; category: (typeof FACILITY_CATEGORIES)[number]; building: string; location: string; description: string;
  capacity: number; amenities: string[]; openingTime: string; closingTime: string; hourlyRate: number; isAvailable: boolean;
  photo: string;
}

export interface DemoPost {
  type: 'News' | 'Event'; title: string; summary: string; content: string; category: (typeof NEWS_CATEGORIES)[number]; photo: string;
  /** Events: days from today. News: days ago it was published. */
  days: number;
  startTime?: string; endTime?: string; location?: string;
}

// Categories map onto the app's existing lists (backend/src/config/constants.ts):
// Conference Hall -> Lecture Hall, Sports Facility -> Sports, Student Centre -> Meeting Room.
export const DEMO_FACILITIES: DemoFacility[] = [
  {
    code: 'AUD-MAIN', name: 'Northbridge Main Auditorium', category: 'Auditorium', building: 'Main Auditorium Building', location: 'Ground floor, main hall',
    description: 'The Main Auditorium is the largest venue on campus and is suitable for university ceremonies, conferences, guest lectures and large-scale events. Tiered seating gives every seat a clear view of the stage, and the venue has a full sound and lighting rig with a control booth at the rear.\n\nBooking rules: requests are reviewed by Estates & Facilities, bookings must fall within opening hours and may last up to 8 hours. A technician is assigned to every approved booking.',
    capacity: 500, amenities: ['Stage', 'PA system', 'Stage lighting', 'Projector', 'Wireless microphones', 'Wheelchair access'],
    openingTime: '08:00', closingTime: '22:00', hourlyRate: 120, isAvailable: true, photo: '1505373877841-8d25f7d46678',
  },
  {
    code: 'CONF-INNOV', name: 'Innovation Conference Hall', category: 'Lecture Hall', building: 'Innovation Centre', location: 'Level 1',
    description: 'The Innovation Conference Hall is equipped for academic presentations, workshops and corporate meetings. Flexible seating can be arranged theatre-style or in workshop clusters, and a dual-screen projection system supports presentations and hybrid sessions.\n\nBooking rules: bookings are reviewed before approval and may last up to 8 hours within opening hours. Please state the expected number of attendees.',
    capacity: 150, amenities: ['Dual projectors', 'Video conferencing', 'Lectern', 'Wireless microphones', 'Wi-Fi', 'Flexible seating'],
    openingTime: '08:00', closingTime: '20:00', hourlyRate: 60, isAvailable: true, photo: '1540575467063-178a50c2df87',
  },
  {
    code: 'LIB-CENTRAL', name: 'Central Library', category: 'Library', building: 'Central Library', location: 'Levels 1 to 3',
    description: 'The Central Library provides quiet study space, group study areas and access to the university\'s print and digital collections. Bookable space covers group study areas on Level 2; silent study on Level 3 remains first come, first served.\n\nBooking rules: group bookings are free, may last up to 8 hours within opening hours, and are reviewed by Library Services.',
    capacity: 200, amenities: ['Wi-Fi', 'Silent zones', 'Group study areas', 'Printing', 'Power outlets'],
    openingTime: '07:00', closingTime: '23:00', hourlyRate: 0, isAvailable: true, photo: '1521587760476-6c12a4b040da',
  },
  {
    code: 'SPT-COMPLEX', name: 'Sports Complex', category: 'Sports', building: 'Sports Complex', location: 'Main arena and athletics track',
    description: 'The Sports Complex includes a multi-purpose arena and an outdoor athletics track, used for training, inter-faculty fixtures and large sporting events such as University Sports Day.\n\nBooking rules: clubs and student groups can request the arena or track for training and events. Bookings are reviewed by Sports & Recreation and may last up to 8 hours within opening hours.',
    capacity: 300, amenities: ['Changing rooms', 'Showers', 'Athletics track', 'Equipment store', 'Spectator seating', 'Floodlights'],
    openingTime: '06:00', closingTime: '22:00', hourlyRate: 25, isAvailable: true, photo: '1461896836934-ffe607ba8211',
  },
  {
    code: 'SPT-BASKET', name: 'Indoor Basketball Court', category: 'Sports', building: 'Sports Complex', location: 'Hall B',
    description: 'A full-size indoor basketball court with a sprung wooden floor, electronic scoreboard and courtside seating. It is used for club training, recreational games and university fixtures.\n\nBooking rules: bookings are reviewed by Sports & Recreation and may last up to 8 hours within opening hours. Non-marking indoor shoes are required.',
    capacity: 50, amenities: ['Sprung floor', 'Scoreboard', 'Changing rooms', 'Equipment store', 'Courtside seating'],
    openingTime: '07:00', closingTime: '22:00', hourlyRate: 15, isAvailable: true, photo: '1546519638-68e109498ffc',
  },
  {
    code: 'SPT-POOL', name: 'University Swimming Pool', category: 'Sports', building: 'Aquatics Centre', location: 'Ground floor',
    description: 'A 25-metre, six-lane indoor pool used for lane swimming, club training and water-based sessions. A lifeguard is on duty during all opening hours.\n\nBooking rules: lanes can be booked for club or group sessions. Bookings are reviewed by Sports & Recreation and may last up to 8 hours within opening hours.',
    capacity: 80, amenities: ['Six lanes', 'Lifeguard on duty', 'Changing rooms', 'Showers', 'Lockers'],
    openingTime: '06:00', closingTime: '21:00', hourlyRate: 0, isAvailable: true, photo: '1519315901367-f34ff9154487',
  },
  {
    code: 'LAB-CA', name: 'Computer Laboratory A', category: 'Laboratory', building: 'School of Computing', location: 'Level 2, Room 2.01',
    description: 'Computer Laboratory A provides workstation access for practical sessions and technical workshops. Each workstation has development tools, office software and access to the university network, with an instructor station connected to the room display.\n\nBooking rules: free to book for coursework, study groups and workshops. Bookings are reviewed and may last up to 8 hours within opening hours.',
    capacity: 40, amenities: ['40 workstations', 'Instructor station', 'Projector', 'Wi-Fi', 'Printing'],
    openingTime: '08:00', closingTime: '21:00', hourlyRate: 0, isAvailable: true, photo: '1531482615713-2afd69097998',
  },
  {
    code: 'LAB-CB', name: 'Computer Laboratory B', category: 'Laboratory', building: 'School of Computing', location: 'Level 2, Room 2.02',
    description: 'Computer Laboratory B mirrors Laboratory A and is laid out in collaborative clusters, making it well suited to group projects, hackathons and tutorial sessions.\n\nBooking rules: free to book for coursework, study groups and workshops. Bookings are reviewed and may last up to 8 hours within opening hours.',
    capacity: 40, amenities: ['40 workstations', 'Group clusters', 'Large display', 'Wi-Fi', 'Whiteboards'],
    openingTime: '08:00', closingTime: '21:00', hourlyRate: 0, isAvailable: true, photo: '1522202176988-66273c2fd55f',
  },
  {
    code: 'SAC-MAIN', name: 'Student Activity Centre', category: 'Meeting Room', building: 'Student Activity Centre', location: 'Ground floor, multi-purpose room',
    description: 'The Student Activity Centre is the home of clubs and societies, with a multi-purpose room for society meetings, rehearsals, socials and student-led events. Furniture can be cleared for performances or set up for meetings.\n\nBooking rules: free for registered clubs and student groups. Bookings are reviewed by Student Affairs and may last up to 8 hours within opening hours.',
    capacity: 120, amenities: ['Movable furniture', 'Sound system', 'Projector', 'Kitchenette', 'Wi-Fi'],
    openingTime: '08:00', closingTime: '22:00', hourlyRate: 0, isAvailable: true, photo: '1554118811-1e0d58224f24',
  },
  {
    code: 'BRD-01', name: 'Boardroom 01', category: 'Meeting Room', building: 'Administration Building', location: 'Level 3',
    description: 'A formal boardroom with a single conference table for committee meetings, interviews and small presentations. A wall-mounted display and video-conferencing kit support remote participants.\n\nBooking rules: free to book for meetings, reviewed before approval, and may last up to 8 hours within opening hours.',
    capacity: 20, amenities: ['Conference table', 'Video conferencing', 'Wall display', 'Whiteboard', 'Wi-Fi'],
    openingTime: '08:00', closingTime: '18:00', hourlyRate: 0, isAvailable: true, photo: '1431540015161-0bf868a2d407',
  },
];

// Event categories map onto the existing list: Student Life / Cultural -> Clubs & Societies, Career Development -> Careers.
export const DEMO_EVENTS: DemoPost[] = [
  {
    type: 'Event', title: 'Research and Technology Exhibition', category: 'Academic', days: 6, startTime: '10:00', endTime: '16:00', location: 'Innovation Conference Hall',
    summary: 'An exhibition showcasing innovative student and faculty research projects, with live demonstrations throughout the day.',
    content: 'The Research and Technology Exhibition brings together final-year, postgraduate and faculty research from across Northbridge University. Visitors can explore project stands, try live demonstrations and speak directly with the researchers behind them.\n\nOrganiser: Office of Research.\nRegistration: open to all students and staff, no registration needed. Project teams who want a stand should contact the Office of Research.',
    photo: '1581091226825-a6a2a5aee158',
  },
  {
    type: 'Event', title: 'Inter-University Basketball Championship', category: 'Sports', days: 13, startTime: '09:00', endTime: '18:00', location: 'Indoor Basketball Court, Sports Complex',
    summary: 'A competitive basketball tournament featuring participating university teams. Come and support the Northbridge squad.',
    content: 'Northbridge University hosts a full day of competitive basketball as university teams meet for the Inter-University Basketball Championship. Group games run through the morning, with knockout rounds and the final in the afternoon.\n\nOrganiser: Sports & Recreation.\nAdmission: free for students and staff with a university ID. Seating is limited to courtside capacity, so arrive early for the final.',
    photo: '1504450758481-7338eba7524a',
  },
  {
    type: 'Event', title: 'Data Science and AI Symposium', category: 'Academic', days: 19, startTime: '09:30', endTime: '17:00', location: 'Innovation Conference Hall',
    summary: 'A symposium exploring emerging developments in artificial intelligence, analytics and data science.',
    content: 'The Data Science and AI Symposium features talks, panel discussions and short research presentations on machine learning, analytics, responsible AI and data engineering. Sessions are aimed at students at every level, with time for questions after each talk.\n\nOrganiser: Faculty of Computing.\nRegistration: free, but places are limited to the hall capacity. Register with the Faculty of Computing office.',
    photo: '1677442136019-21780ecad995',
  },
  {
    type: 'Event', title: 'Freshers Welcome Week', category: 'Clubs & Societies', days: 45, startTime: '09:00', endTime: '17:00', location: 'Student Activity Centre',
    summary: 'An introduction to university life featuring student activities, campus tours and society presentations. Runs all week from the first day.',
    content: 'Freshers Welcome Week helps new students settle into life at Northbridge. Each day includes guided campus tours, information sessions from Student Affairs and Library Services, and presentations from clubs and societies, ending with an evening social.\n\nOrganiser: Student Affairs.\nRegistration: no registration needed. Bring your student ID card to collect a welcome pack from the Student Activity Centre.',
    photo: '1529156069898-49953e39b3ac',
  },
  {
    type: 'Event', title: 'Career and Internship Fair', category: 'Careers', days: 61, startTime: '10:00', endTime: '16:00', location: 'Sports Complex, main arena',
    summary: 'An opportunity for students to meet employers, explore internships and learn about career opportunities.',
    content: 'The Career and Internship Fair brings employers and organisations to campus to talk with students about graduate roles, internships and placements. Advisers from the Career Development Office will run CV clinics and short interview workshops throughout the day.\n\nOrganiser: Career Development Office.\nRegistration: open to all students. Bring printed copies of your CV, and book a CV clinic slot in advance with the Career Development Office.',
    photo: '1556761175-5973dc0f32e7',
  },
  {
    type: 'Event', title: 'Northbridge Annual Innovation Summit', category: 'Academic', days: 83, startTime: '09:00', endTime: '18:00', location: 'Northbridge Main Auditorium',
    summary: 'A university-wide innovation summit featuring technology demonstrations, guest speakers and student-led projects.',
    content: 'The Annual Innovation Summit is Northbridge University\'s flagship day for new ideas. The programme includes keynote talks, technology demonstrations, a student project showcase and a pitch session in which student teams present early-stage ideas to a panel of staff.\n\nOrganiser: Innovation and Research Centre.\nRegistration: free for students and staff. Teams who want to pitch must apply to the Innovation and Research Centre in advance.',
    photo: '1475721027785-f74eccf877e2',
  },
  {
    type: 'Event', title: 'Cultural and Arts Festival', category: 'Clubs & Societies', days: 99, startTime: '12:00', endTime: '22:00', location: 'Northbridge Main Auditorium',
    summary: 'A celebration of creativity, performances, music and cultural diversity across the university community.',
    content: 'The Cultural and Arts Festival celebrates the creativity and diversity of the Northbridge community. Expect music and dance performances, an art exhibition, food stalls run by cultural societies and an evening concert in the Main Auditorium.\n\nOrganiser: Student Affairs with the clubs and societies.\nRegistration: entry is free. Societies who want to perform or run a stall should register with Student Affairs.',
    photo: '1514525253161-7a46d19cd819',
  },
  {
    type: 'Event', title: 'University Sports Day', category: 'Sports', days: 113, startTime: '08:30', endTime: '17:00', location: 'Sports Complex',
    summary: 'An annual sporting event bringing together students, staff and university teams.',
    content: 'University Sports Day brings the whole campus together for track events, relay races, team games and fun events for all abilities. Faculties compete for the Sports Day trophy, and staff teams are encouraged to take part.\n\nOrganiser: Sports & Recreation.\nRegistration: sign up for individual events with Sports & Recreation by the week before. Spectators are welcome without registering.',
    photo: '1552674605-db6ffd4facb5',
  },
];

export const DEMO_NEWS: DemoPost[] = [
  {
    type: 'News', title: 'Northbridge University Announces New Innovation and Research Centre', category: 'Academic', days: 2,
    summary: 'A new centre will bring research groups, student innovators and project spaces together under one roof.',
    content: 'Northbridge University has announced plans for a new Innovation and Research Centre, bringing research groups, student innovation projects and shared project space together in one place.\n\nThe centre will offer bookable project rooms, prototyping equipment and a programme of workshops on research methods and turning ideas into working prototypes. Students from every faculty will be able to apply for space for their projects.\n\nFurther details, including how to apply for project space, will be shared by the Office of Research in the coming weeks.\n\nPublished by the Office of Research.',
    photo: '1532094349884-543bc11b234d',
  },
  {
    type: 'News', title: 'Students Secure Recognition at National Technology Competition', category: 'Academic', days: 4,
    summary: 'A team of Northbridge computing students received a commendation for their campus accessibility app.',
    content: 'A team of final-year computing students has received a commendation at a national student technology competition for their project, an app that helps students with mobility needs find step-free routes across campus.\n\nThe team built the project during their final-year module and refined it with feedback from Student Affairs. The judges highlighted the team\'s user research and attention to accessibility.\n\nThe team will present their work at the Research and Technology Exhibition later this term.\n\nPublished by the Faculty of Computing.',
    photo: '1541339907198-e08756dedf3f',
  },
  {
    type: 'News', title: 'University Expands Industry Collaboration Programme', category: 'Careers', days: 6,
    summary: 'More final-year projects will be set and co-supervised with industry partners from next semester.',
    content: 'The Industry Collaboration Programme is expanding so that more final-year students can work on projects set by external organisations. Projects are co-supervised by an academic supervisor and a contact from the partner organisation.\n\nStudents taking part gain experience of real project briefs, client meetings and delivery deadlines, while partners benefit from fresh ideas. Projects will be offered across computing, business and engineering.\n\nStudents interested in the programme should speak to their programme leader before project selection opens.\n\nPublished by the Career Development Office.',
    photo: '1497366811353-6870744d04b2',
  },
  {
    type: 'News', title: 'Northbridge Launches New Student Development Initiative', category: 'Wellbeing', days: 8,
    summary: 'Free workshops on study skills, wellbeing and leadership are now open to all students.',
    content: 'Student Affairs has launched a new Student Development Initiative offering free workshops in three areas: study skills, personal wellbeing and leadership.\n\nWorkshops run weekly at the Student Activity Centre and are open to students in every year of study. Topics include time management, exam preparation, managing stress and leading a student society. Students who attend six or more workshops will receive a certificate of participation.\n\nThe full timetable is available from Student Affairs.\n\nPublished by Student Affairs.',
    photo: '1517486808906-6ca8b3f04846',
  },
  {
    type: 'News', title: 'Faculty of Computing Hosts International Research Symposium', category: 'Academic', days: 10,
    summary: 'Visiting and Northbridge researchers shared work on data science, artificial intelligence and software engineering.',
    content: 'The Faculty of Computing hosted a research symposium that brought visiting researchers from overseas institutions together with Northbridge staff and postgraduate students to share recent work on data science, artificial intelligence and software engineering.\n\nThe programme included invited talks, short paper presentations and a poster session in which undergraduate students presented their own projects. Discussions continue at the Data Science and AI Symposium in the Innovation Conference Hall, which is open to all students.\n\nSlides from the invited talks are available from the Faculty of Computing office.\n\nPublished by the Faculty of Computing.',
    photo: '1551288049-bebda4e38f71',
  },
  {
    type: 'News', title: 'University Sports Teams Prepare for Inter-University Championship', category: 'Sports', days: 12,
    summary: 'Extra training sessions are under way ahead of the Inter-University Basketball Championship on campus.',
    content: 'Northbridge University\'s basketball squad has stepped up training ahead of the Inter-University Basketball Championship, which the university will host at the Indoor Basketball Court.\n\nThe squad trains three evenings a week, and Sports & Recreation has added open sessions for students who want to try out for the development team. Volunteers are also needed to help run the tournament.\n\nTo volunteer or join an open session, contact Sports & Recreation at the Sports Complex reception.\n\nPublished by Sports & Recreation.',
    photo: '1504450758481-7338eba7524a',
  },
  {
    type: 'News', title: 'Career Development Office Announces Industry Networking Programme', category: 'Careers', days: 15,
    summary: 'A series of small-group networking evenings will help students build professional connections.',
    content: 'The Career Development Office has announced an Industry Networking Programme: a series of small-group evenings at which students can meet professionals working in technology, business and engineering.\n\nEach evening starts with a short talk followed by informal conversations in small groups. Advisers will run a preparation session beforehand on introducing yourself and following up after an event.\n\nPlaces are limited and can be requested through the Career Development Office.\n\nPublished by the Career Development Office.',
    photo: '1515187029135-18ee286d815b',
  },
  {
    type: 'News', title: 'Northbridge University Introduces New Campus Sustainability Initiative', category: 'Campus', days: 18,
    summary: 'New recycling points, refill stations and an energy-saving plan for campus buildings.',
    content: 'Northbridge University has introduced a Campus Sustainability Initiative to reduce waste and energy use across the campus.\n\nThe first steps include new recycling points in every building, water refill stations in the Central Library and Student Activity Centre, and an energy-saving plan for lighting and heating in teaching spaces. Estates & Facilities will publish regular updates on progress.\n\nStudents and staff can suggest ideas or join the volunteer Green Team through Student Affairs.\n\nPublished by Estates & Facilities.',
    photo: '1509391366360-2e959784a276',
  },
];

export const unsplashUrl = (id: string) => `https://images.unsplash.com/photo-${id}?w=1600&q=85&auto=format&fit=crop`;
