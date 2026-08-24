import Button from './Button'

export default function NavigateButton({ address, label }: { address: string; label: string }) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`
  return (
    <a href={url} target="_blank" rel="noreferrer">
      <Button variant="ghost" type="button">
        {label}
      </Button>
    </a>
  )
}
