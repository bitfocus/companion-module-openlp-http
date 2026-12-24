const range = (count) => Array.from({ length: count }, (_, i) => i + 1)

export function getVariables(config) {
	const variables = {
		display_mode: { name: 'Current display mode' },
		screen_hidden: { name: 'Display is blanked (true/false)' },
		slide: { name: 'Current slide number' },
		slide_tag: { name: 'Current slide tag' },
		slide_current: { name: 'Current slide text' },
		slide_next: { name: 'Next slide text' },
		slides_cnt: { name: 'Number of slides in current service item' },
		service_item: { name: 'Current service item' },
		service_count: { name: 'Number of service items' },
	}
	for (const i of range(config.serviceItemLimit)) variables[`si_${i}`] = { name: `${i}. service item` }
	for (const i of range(config.slideItemLimit)) {
		variables[`slide_${i}`] = { name: `${i}. slide` }
		variables[`slide_tag_${i}`] = { name: `${i}. slide tag` }
	}
	return variables
}

/** @param {import('./openlp.js').OpenLP} openlp */
export function getStateValues(openlp) {
	return {
		display_mode: openlp.mode[0].toUpperCase() + openlp.mode.slice(1),
		screen_hidden: openlp.mode === 'blank',
		slide: openlp.slide + 1,
		// While the slides of a new item are loading, the old values stay until onSlides
		...(openlp.slides ? getCurrentSlideValues(openlp) : {}),
	}
}

export function getItemValues(openlp, config) {
	const values = {
		service_item: openlp.items.find((item) => item.selected)?.title ?? '',
		service_count: openlp.items.length,
	}
	for (const i of range(config.serviceItemLimit))
		values[`si_${i}`] = openlp.items[i - 1]?.title ?? config.serviceItemEmptyText
	return values
}

export function getSlideValues(openlp, config) {
	const values = { slides_cnt: openlp.slides.length, ...getCurrentSlideValues(openlp) }
	for (const i of range(config.slideItemLimit)) {
		const slide = openlp.slides[i - 1]
		values[`slide_${i}`] = slide ? (slide.text ?? '') : config.serviceItemEmptyText
		values[`slide_tag_${i}`] = slide?.tag ?? config.serviceItemEmptyText
	}
	return values
}

function getCurrentSlideValues({ slides, slide }) {
	return {
		slide_tag: slides[slide]?.tag ?? '',
		slide_current: slides[slide]?.text ?? '',
		slide_next: slides[slide + 1]?.text ?? '',
	}
}
