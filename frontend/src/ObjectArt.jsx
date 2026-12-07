import { Heart, Star, Music2 } from 'lucide-react'
import { palettes } from './data'
export default function ObjectArt({ data, opened = false, compact = false }) {
  const { designType = 'cassette', title, coverImage, theme, decoration } = data
  const [ink, paper] = palettes[theme] || palettes['Vintage Romance']
  const mark =
    decoration === 'stars' ? (
      <Star />
    ) : decoration === 'notes' ? (
      <Music2 />
    ) : decoration === 'none' ? null : (
      <Heart />
    )
  const label = title || 'For you'
  const photo = coverImage ? <img alt="" src={coverImage} /> : null
  return (
    <div
      role="img"
      aria-label={
        (designType === 'cd' ? 'CD jewel case' : designType) +
        ' with personalized label'
      }
      className={
        'art-stage ' +
        designType +
        (opened ? ' opened' : '') +
        (compact ? ' compact' : '')
      }
      style={{ '--ink': ink, '--paper': paper }}
    >
      {designType === 'cassette' ? (
        <div className="tape-body">
          <i className="screw s1" />
          <i className="screw s2" />
          <i className="screw s3" />
          <i className="screw s4" />
          <div className="tape-label">
            {photo}
            <span>
              {label} {mark}
            </span>
            <div className="reel-window">
              <i />
              <b />
              <i />
            </div>
            <small>
              SIDE A <em>STEREO</em>
            </small>
          </div>
          <div className="tape-base">●　▪　 ▪　●</div>
        </div>
      ) : designType === 'cd' ? (
        <div className="case">
          <div className="laser-disc">
            <b />
          </div>
          <div className="case-lid">
            {photo}
            <span>
              {mark}
              {label}
            </span>
          </div>
        </div>
      ) : designType === 'vinyl' ? (
        <div className="record-set">
          <div className="record">
            <i>{mark}</i>
          </div>
          <div className="record-sleeve">
            {photo}
            <span>
              {mark}
              {label}
            </span>
          </div>
        </div>
      ) : (
        <div className="gift-object">
          <div className="gift-inside">
            {mark}
            <span>{label}</span>
          </div>
          <div className="box-base">
            {photo}
            <i />
          </div>
          <div className="box-lid">
            <b className="bow" />
            <i />
          </div>
          <span className="gift-tag">{label}</span>
        </div>
      )}
    </div>
  )
}
