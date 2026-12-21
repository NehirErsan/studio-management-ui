// Gerçek sunucuya bağlanmadan servislerin doğru adres, yöntem ve veriyle istek gönderdiğini sınar.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { API_URL, ApiError, addDays, startOfWeek } from '../src/api.js';
import { getDashboardSummary } from '../src/services/dashboard.service.js';
import {
  createLessonType, createRoom, deleteLessonType, deleteRoom, getLessonTypes, getRooms, moveRoomSessions,
  updateLessonType, updateRoom,
} from '../src/services/catalog.service.js';
import {
  addSessionMember, createSession, deleteSession, getSessionById, getSessionMembers, getSessions, getTodaySessions,
  removeSessionMember, updateSession,
} from '../src/services/session.service.js';
import { createTrainer, deleteTrainer, getTrainerFee, getTrainers, updateTrainer, updateTrainerFee } from '../src/services/trainer.service.js';
import {
  createMember, deleteMember, getMemberById, getMemberDue, getMemberLessons, getMemberMonthlyFee, getMembers,
  updateMember, updateMemberDue, updateMemberLessons, updateMemberMonthlyFee,
} from '../src/services/member.service.js';
import { createDue, deleteDue, getDues, updateDueStatus } from '../src/services/due.service.js';
import { getFinanceReport } from '../src/services/report.service.js';
import { validateEmail, validateMoney, validateName, validatePassword, validatePeriod, validatePhone } from '../src/utils/validation.js';
import { adminLogin, forgotPassword, getMe, logout, memberLogin, resetPassword, setupAdmin } from '../src/services/auth.service.js';
import { bookSession, cancelBooking, getMyJourney, getMySchedule, getMySummary, joinWaitlist, leaveWaitlist, markNotificationRead } from '../src/services/me.service.js';
import { addGoal, createMemberProfile, getRadar, sendReminders, setMemberActive, updateSettings } from '../src/services/platform.service.js';
import { addToWaitlist, setAttendance } from '../src/services/session.service.js';
import { financeReportToCsv } from '../src/utils/exportCsv.js';

const sessionValues = { date: '2026-12-17', time: '19:30', lessonTypeId: '2', roomId: '3', trainerId: '4', capacity: '12' };
const sessionBody = { date: '2026-12-17', time: '19.30', lessonTypeId: 2, roomId: 3, trainerId: 4, capacity: 12 };

const cases = [
  ['dashboard summary', () => getDashboardSummary(), '/api/dashboard/getDashboardSummary'],
  ['rooms', () => getRooms(), '/api/rooms/getRooms'],
  ['room creation', () => createRoom('  Salon 4 '), '/api/rooms/createRoom', 'POST', { name: 'Salon 4' }],
  ['room update', () => updateRoom(4, 'Salon D'), '/api/rooms/updateRoom/4', 'PUT', { name: 'Salon D' }],
  ['room delete', () => deleteRoom(4), '/api/rooms/deleteRoom/4', 'DELETE'],
  ['room session move', () => moveRoomSessions(1, '2'), '/api/rooms/moveRoomSessions/1', 'PUT', { targetRoomId: 2 }],
  ['lesson types', () => getLessonTypes(), '/api/lesson-types/getLessonTypes'],
  ['lesson type creation', () => createLessonType('Barre'), '/api/lesson-types/createLessonType', 'POST', { name: 'Barre' }],
  ['lesson type update', () => updateLessonType(4, 'Barre Fit'), '/api/lesson-types/updateLessonType/4', 'PUT', { name: 'Barre Fit' }],
  ['lesson type delete', () => deleteLessonType(4), '/api/lesson-types/deleteLessonType/4', 'DELETE'],
  ['trainers', () => getTrainers(), '/api/trainers/getTrainers'],
  ['trainer creation', () => createTrainer({ name: 'Elif ', hourlyFee: '600' }), '/api/trainers/createTrainer', 'POST', { name: 'Elif', hourlyFee: 600 }],
  ['trainer update', () => updateTrainer(2, { name: 'Deniz', hourlyFee: '575.5' }), '/api/trainers/updateTrainer/2', 'PUT', { name: 'Deniz', hourlyFee: 575.5 }],
  ['trainer delete', () => deleteTrainer(2), '/api/trainers/deleteTrainer/2', 'DELETE'],
  ['trainer fee', () => getTrainerFee(2), '/api/trainers/getTrainerFee/2'],
  ['trainer fee update', () => updateTrainerFee(2, '400.25'), '/api/trainers/updateTrainerFee/2', 'PUT', { hourlyFee: 400.25 }],
  ['today’s sessions', () => getTodaySessions(), '/api/sessions/getTodaySessions'],
  ['all sessions', () => getSessions({ date: '', roomId: '' }), '/api/sessions/getSessions'],
  ['filtered sessions', () => getSessions({ date: '2026-12-17', roomId: 3 }), '/api/sessions/getSessions?date=2026-12-17&roomId=3'],
  ['weekly sessions', () => getSessions({ from: '2026-12-14', to: '2026-12-21' }), '/api/sessions/getSessions?from=2026-12-14&to=2026-12-21'],
  ['session detail', () => getSessionById(3), '/api/sessions/getSessionById/3'],
  ['session creation', () => createSession(sessionValues), '/api/sessions/createSession', 'POST', sessionBody],
  ['session update', () => updateSession(3, sessionValues), '/api/sessions/updateSession/3', 'PUT', sessionBody],
  ['session delete', () => deleteSession(3), '/api/sessions/deleteSession/3', 'DELETE'],
  ['session members', () => getSessionMembers(3), '/api/sessions/getSessionMembers/3'],
  ['session member add', () => addSessionMember(3, '7'), '/api/sessions/addSessionMember/3', 'POST', { memberId: 7 }],
  ['session member remove', () => removeSessionMember(3, 7), '/api/sessions/removeSessionMember/3/7', 'DELETE'],
  ['members', () => getMembers(), '/api/members/getMembers'],
  ['member detail', () => getMemberById(1), '/api/members/getMemberById/1'],
  ['member creation', () => createMember('  Ada Yılmaz  '), '/api/members/createMember', 'POST', { name: 'Ada Yılmaz' }],
  ['member update', () => updateMember(1, '  Ada Yılmaz  '), '/api/members/updateMember/1', 'PUT', { name: 'Ada Yılmaz' }],
  ['member delete uses the id, not the name', () => deleteMember(13), '/api/members/deleteMember/13', 'DELETE'],
  ['member lessons', () => getMemberLessons(1), '/api/members/getMemberLessons/1'],
  ['empty member lessons update', () => updateMemberLessons(1, []), '/api/members/updateMemberLessons/1', 'PUT', { lessonTypeIds: [] }],
  ['member monthly fee', () => getMemberMonthlyFee(1), '/api/members/getMemberMonthlyFee/1'],
  ['member monthly fee update', () => updateMemberMonthlyFee(1, '1200.5'), '/api/members/updateMemberMonthlyFee/1', 'PUT', { monthlyFee: 1200.5 }],
  ['member period due', () => getMemberDue(1, '2026-12'), '/api/members/getMemberDue/1/2026-12'],
  ['unpaid member period due update', () => updateMemberDue(1, '2026-12', { amount: '1200.5', isPaid: false }), '/api/members/updateMemberDue/1/2026-12', 'PUT', { amount: 1200.5, isPaid: false }],
  ['dues list', () => getDues({ period: '2026-12', status: 'pending' }), '/api/dues/getDues?period=2026-12&status=pending'],
  ['due creation', () => createDue({ memberId: '3', period: '2026-12', amount: '1000', isPaid: false }), '/api/dues/createDue', 'POST', { memberId: 3, period: '2026-12', amount: 1000, isPaid: false }],
  ['due status', () => updateDueStatus(3, '2026-12', true), '/api/dues/updateDueStatus/3/2026-12', 'PATCH', { isPaid: true }],
  ['due delete', () => deleteDue(3, '2026-12'), '/api/dues/deleteDue/3/2026-12', 'DELETE'],
  ['finance report', () => getFinanceReport('2026-12-20'), '/api/reports/getFinanceReport?date=2026-12-20'],
  // (EKLENDİ) Denge Studio
  ['due paid with a payment method', () => updateDueStatus(3, '2026-12', true, 'kart'), '/api/dues/updateDueStatus/3/2026-12', 'PATCH', { isPaid: true, paymentMethod: 'kart' }],
  ['current user', () => getMe(), '/api/auth/me'],
  ['admin login', () => adminLogin({ username: ' yonetici ', password: 'gizli123' }), '/api/auth/adminLogin', 'POST', { username: 'yonetici', password: 'gizli123' }],
  ['member login (ad + şifre)', () => memberLogin({ name: ' Ada Yılmaz ', password: 'abc123' }), '/api/auth/memberLogin', 'POST', { name: 'Ada Yılmaz', password: 'abc123' }],
  ['first admin setup', () => setupAdmin({ username: 'yonetici', fullName: 'Ece Kaya', email: '', password: 'Sifre1234' }), '/api/auth/setupAdmin', 'POST', { username: 'yonetici', fullName: 'Ece Kaya', email: null, password: 'Sifre1234' }],
  ['logout', () => logout(), '/api/auth/logout', 'POST'],
  ['forgot password', () => forgotPassword('yonetici'), '/api/auth/forgotPassword', 'POST', { username: 'yonetici' }],
  ['reset password', () => resetPassword({ username: 'yonetici', code: ' 123456 ', newPassword: 'Yeni12345' }), '/api/auth/resetPassword', 'POST', { username: 'yonetici', code: '123456', newPassword: 'Yeni12345' }],
  ['member summary has no member id in the URL', () => getMySummary(), '/api/me/getSummary'],
  ['member schedule', () => getMySchedule({ from: '2026-12-21', to: '2026-12-28' }), '/api/me/getSchedule?from=2026-12-21&to=2026-12-28'],
  ['member booking', () => bookSession(9), '/api/me/bookSession/9', 'POST'],
  ['member cancel', () => cancelBooking(9), '/api/me/cancelBooking/9', 'DELETE'],
  ['member waitlist join', () => joinWaitlist(9), '/api/me/joinWaitlist/9', 'POST'],
  ['member waitlist leave', () => leaveWaitlist(9), '/api/me/leaveWaitlist/9', 'DELETE'],
  ['member notification read', () => markNotificationRead(4), '/api/me/markNotificationRead/4', 'PATCH'],
  ['member journey', () => getMyJourney(), '/api/me/getJourney'],
  ['member profile create (boş ders hakkı = sınırsız)', () => createMemberProfile({ name: ' Ada ', email: '', phone: '', isActive: true, membershipStart: '2026-12-01', membershipEnd: '', lessonCredits: '', password: 'abc123' }),
    '/api/member-profiles/createMember', 'POST', { name: 'Ada', email: null, phone: null, isActive: true, membershipStart: '2026-12-01', membershipEnd: null, lessonCredits: null, password: 'abc123' }],
  ['member active toggle', () => setMemberActive(5, false), '/api/member-profiles/setActive/5', 'PATCH', { isActive: false }],
  ['attendance', () => setAttendance(3, 7, false), '/api/sessions/setAttendance/3/7', 'PATCH', { attended: false }],
  ['admin waitlist add', () => addToWaitlist(3, '7'), '/api/sessions/addToWaitlist/3', 'POST', { memberId: 7 }],
  ['journey goal', () => addGoal(5, { title: ' Core ', targetLessons: '10' }), '/api/journey/addGoal/5', 'POST', { title: 'Core', targetLessons: 10 }],
  ['radar', () => getRadar(), '/api/radar/getRadar'],
  ['radar reminders', () => sendReminders({ memberIds: [1, 2], title: ' Sizi özledik ', message: ' Merhaba ' }), '/api/radar/sendReminders', 'POST', { memberIds: [1, 2], title: 'Sizi özledik', message: 'Merhaba' }],
  ['settings', () => updateSettings({ studioName: 'Denge', phone: '', email: '', address: '', dueDay: '10', reminderDays: '7', inactiveDays: '14', cancelThreshold: '3', cancelWindowHours: '2' }),
    '/api/settings/updateSettings', 'PUT', { studioName: 'Denge', phone: '', email: '', address: '', dueDay: 10, reminderDays: 7, inactiveDays: 14, cancelThreshold: 3, cancelWindowHours: 2 }],
];

for (const [name, call, path, method = 'GET', body] of cases) {
  test(name, async ({ mock }) => {
    const transport = mock.method(globalThis, 'fetch', async () => Response.json({ id: 42 }));
    assert.deepEqual(await call(), { id: 42 });
    assert.equal(transport.mock.callCount(), 1);
    const [url, options] = transport.mock.calls[0].arguments;
    assert.equal(url, API_URL + path);
    assert.equal(options.method, method);
    assert.equal(options.credentials, 'include');   // (EKLENDİ) oturum çerezi her istekte gider
    assert.deepEqual(options.body === undefined ? undefined : JSON.parse(options.body), body);
  });
}

test('204 No Content responses resolve to null instead of failing', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  assert.equal(await deleteMember(5), null);
});

test('409 conflict messages from the API reach the user', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'İşlem iş kuralı nedeniyle yapılamadı.', detail: '"Salon 1" salonuna bağlı 2 oturum var.' }, { status: 409 }),
  );
  await assert.rejects(deleteRoom(1), (error) => error instanceof ApiError && error.status === 409 && error.message.includes('2 oturum'));
});

test('read signals are forwarded to the shared transport', async ({ mock }) => {
  let signal;
  mock.method(globalThis, 'fetch', async (_url, options) => {
    signal = options.signal;
    return Response.json([]);
  });
  const controller = new AbortController();
  await getMembers({ signal: controller.signal });
  assert.equal(signal.aborted, false);
  controller.abort();
  assert.equal(signal.aborted, true);
});

test('service errors preserve transport messages and validation details', async ({ mock }) => {
  mock.method(globalThis, 'fetch', async () =>
    Response.json({ title: 'Geçersiz istek', errors: { name: ['Ad zorunludur.'] } }, { status: 400 }),
  );
  await assert.rejects(createMember(''), (error) =>
    error instanceof ApiError && error.status === 400 && error.details[0] === 'Ad zorunludur.',
  );
});

test('client-side validation blocks empty or invalid input with a reason', () => {
  assert.match(validateName('   ', 'Üye adı'), /boş/);
  assert.match(validateName('A', 'Üye adı'), /en az 2/);
  assert.equal(validateName('Ada', 'Üye adı'), '');
  assert.match(validateMoney('-5', 'Tutar'), /negatif/);
  assert.match(validateMoney('10.123', 'Tutar'), /iki ondalık/);
  assert.match(validateMoney('0', 'Tutar', { positive: true }), /büyük/);
  assert.equal(validateMoney('1000', 'Tutar'), '');
  assert.notEqual(validatePeriod('2026-13'), '');
  assert.equal(validatePeriod('2026-12'), '');
});

test('week helpers start on Monday', () => {
  assert.equal(startOfWeek('2026-12-20'), '2026-12-14'); // Pazar → önceki pazartesi
  assert.equal(startOfWeek('2026-12-14'), '2026-12-14');
  assert.equal(addDays('2026-12-28', 7), '2027-01-04');
});

test('CSV export writes API totals as-is with Turkish Excel separators', () => {
  const csv = financeReportToCsv({
    referenceDate: '2026-12-20',
    week: { start: '2026-12-14', end: '2026-12-20', collected: 1000, collectedCount: 1 },
    month: { period: '2026-12', start: '2026-12-01', end: '2026-12-31', collected: 1000, collectedCount: 1, pending: 1000, pendingCount: 1 },
    outstanding: { amount: 1000, count: 1 },
    trend: [{ period: '2026-12', collected: 1000, pending: 1000 }],
    trainerWorkload: [{ trainer: 'Ece', sessionCount: 2, hourlyFee: 600, estimatedPayout: 1200 }],
  });
  assert.ok(csv.startsWith('\uFEFF'));
  assert.match(csv, /Haftalık tahsilat;2026-12-14;2026-12-20;1000,00;1/);
  assert.match(csv, /Ece;2;600,00;1200,00/);
});

test('page and hook files do not own API endpoints or make requests directly', () => {
  for (const directory of ['pages', 'hooks', 'components']) {
    const url = new URL(`../src/${directory}/`, import.meta.url);
    for (const name of readdirSync(url)) {
      const source = readFileSync(new URL(name, url), 'utf8');
      assert.doesNotMatch(source, /\/api\/|\brequest\s*\(|\bfetch\s*\(/, name);
    }
  }
});

test('platform validation rules give the reason', () => {
  assert.equal(validateEmail(''), '');
  assert.match(validateEmail('ada@'), /Geçerli/);
  assert.match(validatePhone('12'), /7-20/);
  assert.match(validatePassword('abcdef'), /harf ve bir rakam/);
  assert.match(validatePassword('ab1'), /en az 6/);
  assert.equal(validatePassword('abc123'), '');
});
