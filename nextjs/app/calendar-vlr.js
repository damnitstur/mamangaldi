import { bootCalendarListings } from './calendar-vlr/init';
import { renderCalendar } from './calendar-vlr/render';
import {
    formatHargaSingkat,
    getPriceInfo,
    formatYMD,
} from './calendar-vlr/utils';
import {
    getHargaFormat,
    setHargaFormat,
} from './calendar-vlr/state';

bootCalendarListings();

Object.assign(window, {
    renderCalendar,
    formatHargaSingkat,
    getPriceInfo,
    formatYMD,
    getCalendarHargaFormat: getHargaFormat,
    setCalendarHargaFormat: setHargaFormat,
});

export {
    renderCalendar,
    formatHargaSingkat,
    formatYMD,
    getHargaFormat,
    getPriceInfo,
    setHargaFormat,
};