import { useEffect, useMemo, useState } from 'react'
import * as d3 from 'd3'
import { feature } from 'topojson-client'
import worldTopology from 'world-atlas/countries-110m.json'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import heroImg from './assets/hero.png'
import './App.css'

const WIDTH = 500
const HEIGHT = 400
const MARGIN = { top: 16, right: 60, bottom: 16, left: 130 }

// The world atlas uses this name; our dataset uses the short form.
const COUNTRY_NAME_ALIASES = {
  'United States': 'United States of America',
}

// Shared sequential ramp: every value-encoded mark in the app (bars and map
// fills) reads off this same scale, so a color always means the same count.
// https://coolors.co/defffc-e2e4f6-e7c8dd-dbafc1-86626e
const COLOR_RANGE = ['#e2e4f6', '#e7c8dd', '#dbafc1', '#86626e']
const UNMATCHED_FILL = '#d4d4d8'
const COUNTRY_BORDER = '#cbd5e1'
const OUTLINE_COLOR_HOVER = '#1e1b4b'
const OCEAN_FILL = '#defffc'
const GLOBE_TILT = -20
const ROTATION_DEGREES_PER_SECOND = 6

function Barplot({ data, colorScale, hoveredCountry, onHoverCountry }) {
  const innerWidth = WIDTH - MARGIN.left - MARGIN.right
  const innerHeight = HEIGHT - MARGIN.top - MARGIN.bottom

  const yScale = d3
    .scaleBand()
    .domain(data.map((d) => d.country))
    .range([0, innerHeight])
    .padding(0.2)

  const xScale = d3
    .scaleLinear()
    .domain([0, d3.max(data, (d) => d.students)])
    .range([0, innerWidth])

  return (
    <svg width={WIDTH} height={HEIGHT}>
      <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
        <line
          x1={0}
          x2={0}
          y1={0}
          y2={innerHeight}
          stroke="currentColor"
          opacity={0.2}
        />
        {data.map((d) => {
          const barHeight = yScale.bandwidth()
          const barWidth = xScale(d.students)
          const y = yScale(d.country)
          const isHovered = hoveredCountry === d.country
          const isDimmed = hoveredCountry != null && !isHovered

          return (
            <g
              key={d.country}
              onMouseEnter={() => onHoverCountry(d.country)}
              onMouseLeave={() => onHoverCountry(null)}
              style={{ cursor: 'pointer', opacity: isDimmed ? 0.35 : 1 }}
            >
              <rect
                x={0}
                y={y}
                width={barWidth}
                height={barHeight}
                rx={4}
                fill={colorScale(d.students)}
                stroke={isHovered ? OUTLINE_COLOR_HOVER : 'none'}
                strokeWidth={isHovered ? 2 : 0}
              />
              <text
                x={-8}
                y={y + barHeight / 2}
                textAnchor="end"
                dominantBaseline="middle"
                fontSize={12}
                fontWeight={isHovered ? 700 : 400}
                fontFamily="Helvetica, 'Helvetica Neue', Arial, sans-serif"
                fill="currentColor"
              >
                {d.country}
              </text>
              <text
                x={barWidth + 6}
                y={y + barHeight / 2}
                textAnchor="start"
                dominantBaseline="middle"
                fontSize={12}
                fontWeight={isHovered ? 700 : 400}
                fontFamily="Helvetica, 'Helvetica Neue', Arial, sans-serif"
                fill="currentColor"
              >
                {d.students}
              </text>
            </g>
          )
        })}
      </g>
    </svg>
  )
}

function GlobeChart({ data, colorScale, hoveredCountry, onHoverCountry }) {
  const [rotation, setRotation] = useState(0)
  const [isPaused, setIsPaused] = useState(false)

  // Spin continuously unless the pointer is over the globe — otherwise a
  // country's <title> tooltip is unreadable while it's sliding past.
  useEffect(() => {
    if (isPaused) return
    let frameId
    let last = performance.now()
    const tick = (now) => {
      const dt = now - last
      last = now
      setRotation((r) => r + ROTATION_DEGREES_PER_SECOND * (dt / 1000))
      frameId = requestAnimationFrame(tick)
    }
    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [isPaused])

  // Keyed by the world atlas's country name, so a path can look up both the
  // student count and the canonical dataset name to report on hover.
  const dataByTopoName = useMemo(
    () =>
      new Map(
        data.map((d) => [
          COUNTRY_NAME_ALIASES[d.country] ?? d.country,
          { country: d.country, students: d.students },
        ])
      ),
    [data]
  )

  const countries = useMemo(
    () => feature(worldTopology, worldTopology.objects.countries).features,
    []
  )

  // Scale/translate/clipAngle only depend on the viewport, so the projection
  // is built once and just re-rotated as `rotation` animates.
  const projection = useMemo(
    () => d3.geoOrthographic().fitSize([WIDTH, HEIGHT], { type: 'Sphere' }),
    []
  )

  // Unlike the flat map, path geometry here genuinely changes every frame
  // (rotation moves every country), so it's recomputed each render rather
  // than memoized against a static input.
  projection.rotate([rotation, GLOBE_TILT, 0])
  const pathGenerator = d3.geoPath(projection)
  const oceanPath = pathGenerator({ type: 'Sphere' })

  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <path d={oceanPath} fill={OCEAN_FILL} />
      {countries.map((country) => {
        const d = pathGenerator(country)
        if (!d) return null // clipped to the far side of the globe

        const match = dataByTopoName.get(country.properties.name)
        const fill = match ? colorScale(match.students) : UNMATCHED_FILL
        const isHovered = match && hoveredCountry === match.country
        const isDimmed = hoveredCountry != null && !isHovered

        return (
          <path
            key={country.id ?? country.properties.name}
            d={d}
            fill={fill}
            stroke={COUNTRY_BORDER}
            strokeWidth={isHovered ? 2 : match ? 1 : 0.5}
            style={{
              opacity: isDimmed ? 0.5 : 1,
              cursor: match ? 'pointer' : 'default',
            }}
            onMouseEnter={() => match && onHoverCountry(match.country)}
            onMouseLeave={() => match && onHoverCountry(null)}
          >
            <title>
              {country.properties.name}
              {match != null ? `: ${match.students} students` : ''}
            </title>
          </path>
        )
      })}
    </svg>
  )
}

function Legend({ colorScale, maxStudents }) {
  return (
    <div className="legend">
      <span className="legend-label">Min: 0</span>
      <span
        className="legend-gradient"
        style={{
          background: `linear-gradient(to right, ${colorScale(0)}, ${colorScale(
            maxStudents
          )})`,
        }}
      />
      <span className="legend-label">Max: {maxStudents}</span>
    </div>
  )
}

function App() {
  const [hoveredCountry, setHoveredCountry] = useState(null)

  const data = [
  { country: "United States", students: 68 },
  { country: "France", students: 21 },
  { country: "United Kingdom", students: 21 },
  { country: "Germany", students: 20 },
  { country: "Switzerland", students: 13 },
  { country: "Spain", students: 10 },
  { country: "Netherlands", students: 9 },
  { country: "India", students: 9 },
  { country: "Singapore", students: 8 },
  { country: "Ireland", students: 8 },
  { country: "Sweden", students: 7 },
  { country: "Australia", students: 7 },
  { country: "Canada", students: 6 },
  { country: "Finland", students: 5 },
  { country: "Mexico", students: 4 },
  { country: "Brazil", students: 4 },
  { country: "Saudi Arabia", students: 3 },
  { country: "Romania", students: 3 },
  { country: "Philippines", students: 3 },
  { country: "New Zealand", students: 3 },
];

  const maxStudents = d3.max(data, (d) => d.students)

  const colorScale = d3
    .scaleLinear()
    .domain(COLOR_RANGE.map((_, i) => (i / (COLOR_RANGE.length - 1)) * maxStudents))
    .range(COLOR_RANGE)
    .interpolate(d3.interpolateHcl)

  return (
    <div className="app-container">
      <h1 className="chart-title">Student Distribution by Country</h1>
      <div className="charts-row">
        <Barplot
          data={data}
          colorScale={colorScale}
          hoveredCountry={hoveredCountry}
          onHoverCountry={setHoveredCountry}
        />
        <GlobeChart
          data={data}
          colorScale={colorScale}
          hoveredCountry={hoveredCountry}
          onHoverCountry={setHoveredCountry}
        />
      </div>
      <Legend colorScale={colorScale} maxStudents={maxStudents} />
    </div>
  )

}

export default App
